<?php

namespace App\Http\Controllers;

use App\Models\Tasa;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class TasaController extends Controller
{
    private function normalizarCadena($texto)
    {
        if (empty($texto)) return '';
        $texto = mb_strtolower(trim((string)$texto), 'UTF-8');
        $acentos = ['á'=>'a', 'é'=>'e', 'í'=>'i', 'ó'=>'o', 'ú'=>'u', 'ü'=>'u', 'ñ'=>'n'];
        $texto = strtr($texto, $acentos);
        $texto = preg_replace('/\s+/', ' ', $texto);
        return trim($texto);
    }

    public function guardarBatch(Request $request)
    {
        $datos = $request->json()->all();
        $source = $request->header('X-Source', 'web_scraper');

        if (empty($datos) || !is_array($datos)) {
            return response()->json(['error' => 'No se recibieron datos válidos'], 400);
        }

        $sanearTexto = function($valor) {
            if (is_array($valor)) return json_encode($valor, JSON_UNESCAPED_UNICODE);
            $str = trim((string)$valor);
            return ($str === '' || strtolower($str) === 'null') ? null : $str;
        };

        $sanearNumero = function($valor) {
            if (is_array($valor)) $valor = $valor[0] ?? null;
            if ($valor === null || $valor === '' || !is_numeric($valor)) return null;
            $num = (float)$valor;
            return ($num <= 0) ? null : $num;
        };

        $insertados = 0;
        $actualizados = 0;
        $sinCambios = 0;
        $idsActivos = [];

        DB::beginTransaction();
        try {
            // Obtenemos todos los registros existentes para matching en memoria
            $registrosExistentes = DB::table('tasas')->get();

            foreach ($datos as $item) {
                $banco = $sanearTexto($item['banco_nombre'] ?? 'Banco Desconocido');
                $nombre = $sanearTexto($item['nombre_comercial'] ?? 'Crédito Estándar');
                $categoria = strtolower($sanearTexto($item['categoria_estandarizada'] ?? 'otro') ?? 'otro');
                $condiciones = $sanearTexto($item['condiciones_especiales'] ?? null);
                $url_origen = $item['url_origen'] ?? null;
                $tipoPagina = $sanearTexto($item['tipo_pagina'] ?? null);

                $tasa = $sanearNumero($item['tasa_interes_anual'] ?? null);
                $tasaTipo = $sanearTexto($item['tasa_tipo'] ?? null);
                
                if ($tasa !== null && $tasa > 0) {
                    $tasaTipo = 'numeric';
                } elseif (empty($tasaTipo) || $tasaTipo === 'numeric') {
                    $tasaTipo = 'not_published';
                }

                $montoMin = $sanearNumero($item['monto_minimo'] ?? null);
                $montoMax = $sanearNumero($item['monto_maximo'] ?? null);
                $plazoMin = $sanearNumero($item['plazo_minimo'] ?? null);
                $plazoMax = $sanearNumero($item['plazo_maximo'] ?? null);

                $bancoNorm = $this->normalizarCadena($banco);
                $nombreNorm = $this->normalizarCadena($nombre);

                // Búsqueda de identidad estable del registro
                $existente = null;

                if ($source === 'pdf_scraper') {
                    foreach ($registrosExistentes as $reg) {
                        if ($this->normalizarCadena($reg->banco_nombre) === $bancoNorm && 
                            strtolower((string)$reg->categoria_estandarizada) === $categoria) {
                            $existente = $reg;
                            if (empty($reg->tasa_interes_anual)) break;
                        }
                    }
                } else {
                    // Scraper Web: Identidad diferenciada según tipo_pagina
                    foreach ($registrosExistentes as $reg) {
                        $mismoBanco = ($this->normalizarCadena($reg->banco_nombre) === $bancoNorm);
                        if (!$mismoBanco) continue;

                        $esProductPage = (($tipoPagina === 'PRODUCT_PAGE') || (($reg->tipo_pagina ?? null) === 'PRODUCT_PAGE') || (!empty($url_origen) && (strpos($url_origen, '/detalle-producto/') !== false || strpos($url_origen, '/credito-agil') !== false || strpos($url_origen, '/credito-pacifico') !== false || strpos($url_origen, '/refinanciamiento-credito') !== false)));
                        $mismaUrl = (!empty($url_origen) && !empty($reg->url_origen) && trim(strtolower((string)$url_origen)) === trim(strtolower((string)$reg->url_origen)));

                        if ($esProductPage && $mismaUrl) {
                            // PRODUCT_PAGE: 1 URL = 1 oferta principal (banco_nombre + url_origen es una única entidad persistente)
                            // Cambio de nombre del LLM no crea nuevo registro, sino que se asimila y actualiza al existente.
                            $existente = $reg;
                            break;
                        }

                        // Para CATALOG_PAGE o ítems sin coincidencia por URL dedicada, igualamos por Nombre Comercial
                        $mismoNombre = ($this->normalizarCadena($reg->nombre_comercial) === $nombreNorm);
                        if ($mismoNombre && (empty($url_origen) || empty($reg->url_origen) || $mismaUrl)) {
                            $existente = $reg;
                            break;
                        }
                    }
                }

                if (!$existente && $source === 'pdf_scraper') {
                    continue;
                }

                if (!$existente) {
                    // Registro nuevo (INSERT)
                    $nuevoId = DB::table('tasas')->insertGetId([
                        'active' => true,
                        'banco_nombre' => $banco,
                        'nombre_comercial' => $nombre,
                        'categoria_estandarizada' => $categoria,
                        'tasa_interes_anual' => $tasa,
                        'tasa_tipo' => $tasaTipo,
                        'monto_minimo' => $montoMin,
                        'monto_maximo' => $montoMax,
                        'plazo_minimo' => $plazoMin,
                        'plazo_maximo' => $plazoMax,
                        'condiciones_especiales' => $condiciones,
                        'url_origen' => $url_origen,
                        'tipo_pagina' => $tipoPagina,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                    $idsActivos[] = $nuevoId;
                    $registrosExistentes->push((object)[
                        'id' => $nuevoId,
                        'active' => true,
                        'banco_nombre' => $banco,
                        'nombre_comercial' => $nombre,
                        'categoria_estandarizada' => $categoria,
                        'tasa_interes_anual' => $tasa,
                        'tasa_tipo' => $tasaTipo,
                        'monto_minimo' => $montoMin,
                        'monto_maximo' => $montoMax,
                        'plazo_minimo' => $plazoMin,
                        'plazo_maximo' => $plazoMax,
                        'condiciones_especiales' => $condiciones,
                        'url_origen' => $url_origen,
                        'tipo_pagina' => $tipoPagina,
                    ]);
                    $insertados++;
                } else {
                    $idsActivos[] = $existente->id;

                    // BLINDAJE DE INTEGRIDAD CONTRA NULL (Reglas 11 y 17, Fase 7)
                    // Nunca permitir que un nuevo dato nulo o 0 destruya un valor numérico previamente válido en BD.
                    $tasaFinal = ($tasa !== null && $tasa > 0) ? $tasa : (($existente->tasa_interes_anual > 0 && is_numeric($existente->tasa_interes_anual)) ? (float)$existente->tasa_interes_anual : null);
                    $tasaTipoFinal = ($tasaFinal !== null && $tasaFinal > 0) ? 'numeric' : (!empty($tasaTipo) ? $tasaTipo : ($existente->tasa_tipo ?? 'not_published'));
                    
                    $montoMinFinal = ($montoMin !== null && $montoMin > 0) ? $montoMin : (($existente->monto_minimo > 0 && is_numeric($existente->monto_minimo)) ? (float)$existente->monto_minimo : null);
                    $montoMaxFinal = ($montoMax !== null && $montoMax > 0) ? $montoMax : (($existente->monto_maximo > 0 && is_numeric($existente->monto_maximo)) ? (float)$existente->monto_maximo : null);
                    $plazoMinFinal = ($plazoMin !== null && $plazoMin > 0) ? (int)$plazoMin : (($existente->plazo_minimo > 0 && is_numeric($existente->plazo_minimo)) ? (int)$existente->plazo_minimo : null);
                    $plazoMaxFinal = ($plazoMax !== null && $plazoMax > 0) ? (int)$plazoMax : (($existente->plazo_maximo > 0 && is_numeric($existente->plazo_maximo)) ? (int)$existente->plazo_maximo : null);
                    $condicionesFinal = !empty($condiciones) ? $condiciones : $existente->condiciones_especiales;
                    $urlFinal = !empty($url_origen) ? $url_origen : $existente->url_origen;
                    $tipoPaginaFinal = !empty($tipoPagina) ? $tipoPagina : ($existente->tipo_pagina ?? null);
                    
                    $nombreFinal = ($source === 'pdf_scraper' && !empty($existente->nombre_comercial)) ? $existente->nombre_comercial : $nombre;

                    // Comparación estricta campo a campo
                    $hayCambios = false;
                    if (!($existente->active ?? true)) $hayCambios = true;
                    if (trim((string)$existente->banco_nombre) !== trim((string)$banco)) $hayCambios = true;
                    if (trim((string)$existente->nombre_comercial) !== trim((string)$nombreFinal)) $hayCambios = true;
                    if ((float)($existente->tasa_interes_anual ?? 0) !== (float)($tasaFinal ?? 0)) $hayCambios = true;
                    if ((string)$existente->tasa_tipo !== (string)$tasaTipoFinal) $hayCambios = true;
                    if ((float)($existente->monto_minimo ?? 0) !== (float)($montoMinFinal ?? 0)) $hayCambios = true;
                    if ((float)($existente->monto_maximo ?? 0) !== (float)($montoMaxFinal ?? 0)) $hayCambios = true;
                    if ((int)($existente->plazo_minimo ?? 0) !== (int)($plazoMinFinal ?? 0)) $hayCambios = true;
                    if ((int)($existente->plazo_maximo ?? 0) !== (int)($plazoMaxFinal ?? 0)) $hayCambios = true;
                    if (trim((string)($existente->condiciones_especiales ?? '')) !== trim((string)($condicionesFinal ?? ''))) $hayCambios = true;
                    if (trim((string)($existente->url_origen ?? '')) !== trim((string)($urlFinal ?? ''))) $hayCambios = true;
                    if (trim((string)($existente->tipo_pagina ?? '')) !== trim((string)($tipoPaginaFinal ?? ''))) $hayCambios = true;

                    if (!$hayCambios) {
                        $sinCambios++;
                    } else {
                        DB::table('tasas')->where('id', $existente->id)->update([
                            'active' => true,
                            'banco_nombre' => $banco,
                            'nombre_comercial' => $nombreFinal,
                            'categoria_estandarizada' => $categoria,
                            'tasa_interes_anual' => $tasaFinal,
                            'tasa_tipo' => $tasaTipoFinal,
                            'monto_minimo' => $montoMinFinal,
                            'monto_maximo' => $montoMaxFinal,
                            'plazo_minimo' => $plazoMinFinal,
                            'plazo_maximo' => $plazoMaxFinal,
                            'condiciones_especiales' => $condicionesFinal,
                            'url_origen' => $urlFinal,
                            'tipo_pagina' => $tipoPaginaFinal,
                            'updated_at' => now(),
                        ]);
                        
                        $existente->active = true;
                        $existente->banco_nombre = $banco;
                        $existente->nombre_comercial = $nombreFinal;
                        $existente->categoria_estandarizada = $categoria;
                        $existente->tasa_interes_anual = $tasaFinal;
                        $existente->tasa_tipo = $tasaTipoFinal;
                        $existente->monto_minimo = $montoMinFinal;
                        $existente->monto_maximo = $montoMaxFinal;
                        $existente->plazo_minimo = $plazoMinFinal;
                        $existente->plazo_maximo = $plazoMaxFinal;
                        $existente->condiciones_especiales = $condicionesFinal;
                        $existente->url_origen = $urlFinal;
                        $existente->tipo_pagina = $tipoPaginaFinal;
                        
                        $actualizados++;
                    }
                }
            }

            // SINCRONIZACIÓN POR LOTE (Fase 12):
            // Marcar como inactivas (active = false) las ofertas de los bancos procesados en este lote que ya no aparecieron en el scraping actual.
            if ($source !== 'pdf_scraper' && !empty($idsActivos)) {
                $bancosReportados = [];
                foreach ($datos as $item) {
                    if (!empty($item['banco_nombre'])) {
                        $bancosReportados[] = trim((string)$item['banco_nombre']);
                    }
                }
                $bancosReportados = array_unique($bancosReportados);
                if (!empty($bancosReportados)) {
                    DB::table('tasas')
                        ->whereIn('banco_nombre', $bancosReportados)
                        ->whereNotIn('id', $idsActivos)
                        ->where('active', true)
                        ->update(['active' => false, 'updated_at' => now()]);
                }
            }

            DB::commit();
            
            // Invalida la caché de tasas para asegurar datos frescos
            \Illuminate\Support\Facades\Cache::flush();

            Log::info("Araña ETL procesado: Insertados: {$insertados}, Actualizados: {$actualizados}, Sin Cambios (NO-OP): {$sinCambios}.");
            return response()->json([
                'message' => 'Lote procesado correctamente',
                'insertados' => $insertados,
                'actualizados' => $actualizados,
                'sin_cambios' => $sinCambios,
                'total_recibidos' => count($datos)
            ], 200);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error("Error guardando datos del ETL Araña: " . $e->getMessage());
            return response()->json(['error' => 'Error interno del servidor al guardar', 'detalle' => $e->getMessage()], 500);
        }
    }

    public function buscarTasas(Request $request)
    {
        $categoria = $request->query('categoria');
        $monto = $request->query('monto');
        $plazo = $request->query('plazo');
        
        $cacheKey = "tasas_" . md5(json_encode([$categoria, $monto, $plazo]));
        
        $tasas = \Illuminate\Support\Facades\Cache::remember($cacheKey, 60, function () use ($categoria, $monto, $plazo) {
            $query = Tasa::query()->where('active', true);
            
            if (!empty($categoria) && $categoria !== 'todos') {
                $query->where('categoria_estandarizada', $categoria);
            }
            
            // No descartar productos que legítimamente tienen monto_maximo o plazo_maximo null (Reglas 6 y 7)
            if (!empty($monto) && is_numeric($monto)) {
                $query->where(function($q) use ($monto) {
                    $q->where(function($maxQ) use ($monto) {
                        $maxQ->where('monto_maximo', '>=', $monto)
                             ->orWhereNull('monto_maximo');
                    })->where(function($minQ) use ($monto) {
                        $minQ->where('monto_minimo', '<=', $monto)
                             ->orWhereNull('monto_minimo');
                    });
                });
            }
            
            if (!empty($plazo) && is_numeric($plazo)) {
                $query->where(function($q) use ($plazo) {
                    $q->where(function($maxQ) use ($plazo) {
                        $maxQ->where('plazo_maximo', '>=', $plazo)
                             ->orWhereNull('plazo_maximo');
                    })->where(function($minQ) use ($plazo) {
                        $minQ->where('plazo_minimo', '<=', $plazo)
                             ->orWhereNull('plazo_minimo');
                    });
                });
            }
            
            return $query->orderByRaw('tasa_interes_anual IS NULL ASC, tasa_interes_anual ASC')->get();
        });
        
        return response()->json($tasas, 200);
    }
}