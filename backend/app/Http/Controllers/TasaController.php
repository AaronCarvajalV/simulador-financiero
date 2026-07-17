<?php

namespace App\Http\Controllers;

use App\Models\Tasa;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class TasaController extends Controller
{
    public function guardarBatch(Request $request)
    {
        $datos = $request->json()->all();
        $source = $request->header('X-Source', 'web_scraper');

        if (empty($datos) || !is_array($datos)) {
            return response()->json(['error' => 'No se recibieron datos válidos'], 400);
        }

        $sanearTexto = function($valor) {
            if (is_array($valor)) {
                return json_encode($valor, JSON_UNESCAPED_UNICODE);
            }
            return (string) $valor;
        };

        $sanearNumero = function($valor) {
            if (is_array($valor)) {
                return is_numeric($valor[0] ?? null) ? (float) $valor[0] : null;
            }
            return is_numeric($valor) ? (float) $valor : null;
        };

        try {
            foreach ($datos as $item) {
                $banco = $sanearTexto($item['banco_nombre'] ?? 'Banco Desconocido');
                $nombre = $sanearTexto($item['nombre_comercial'] ?? 'Crédito Estándar');
                $categoria = $sanearTexto($item['categoria_estandarizada'] ?? 'otro');
                $condiciones = $sanearTexto($item['condiciones_especiales'] ?? null);
                $url_origen = $item['url_origen'] ?? null;

                $tasa = $sanearNumero($item['tasa_interes_anual'] ?? 0) ?? 0;
                
                if ($source === 'pdf_scraper') {
                    // Buscar si existe algún crédito de este banco y categoría al que le falte la tasa
                    $existente = DB::table('tasas')
                        ->where('banco_nombre', $banco)
                        ->where('categoria_estandarizada', $categoria)
                        ->where(function($q) {
                            $q->whereNull('tasa_interes_anual')->orWhere('tasa_interes_anual', 0);
                        })
                        ->first();
                    
                    if ($existente) {
                        // Actualizar el registro web existente con la data real del PDF
                        DB::table('tasas')->where('id', $existente->id)->update([
                            'tasa_interes_anual' => $tasa ?: $existente->tasa_interes_anual,
                            'monto_minimo' => $sanearNumero($item['monto_minimo'] ?? null) ?: $existente->monto_minimo,
                            'monto_maximo' => $sanearNumero($item['monto_maximo'] ?? null) ?: $existente->monto_maximo,
                            'plazo_minimo' => $sanearNumero($item['plazo_minimo'] ?? null) ?: $existente->plazo_minimo,
                            'plazo_maximo' => $sanearNumero($item['plazo_maximo'] ?? null) ?: $existente->plazo_maximo,
                            'url_origen' => $url_origen ?: $existente->url_origen, // Guardamos el link oficial
                            'updated_at' => now(),
                        ]);
                    }
                    // Si no existe uno web que rellenar, lo ignoramos para evitar crear nombres legales feos (ej "Banco de prueba pdf2")
                } else {
                    // Si viene del scraper web (HTML), creamos la oferta comercial normal
                    DB::table('tasas')->updateOrInsert(
                        [
                            'banco_nombre' => $banco,
                            'nombre_comercial' => $nombre
                        ],
                        [
                            'categoria_estandarizada' => $categoria,
                            'tasa_interes_anual' => $tasa ?: null, // Guardar 0 como null para que el PDF scraper lo encuentre
                            'monto_minimo' => $sanearNumero($item['monto_minimo'] ?? null),
                            'monto_maximo' => $sanearNumero($item['monto_maximo'] ?? null),
                            'plazo_minimo' => $sanearNumero($item['plazo_minimo'] ?? null),
                            'plazo_maximo' => $sanearNumero($item['plazo_maximo'] ?? null),
                            'condiciones_especiales' => $condiciones,
                            'url_origen' => $url_origen,
                            'updated_at' => now(),
                            'created_at' => now(), // created_at no se actualiza en un update de updateOrInsert nativo, pero al pasarlo se setea en Insert
                        ]
                    );
                }
            }

            Log::info("La Araña insertó/actualizó " . count($datos) . " registros exitosamente.");
            return response()->json(['message' => 'Lote guardado correctamente'], 201);

        } catch (\Exception $e) {
            Log::error("Error guardando datos de la Araña: " . $e->getMessage());
            return response()->json(['error' => 'Error interno del servidor al guardar', 'detalle' => $e->getMessage()], 500);
        }
    }

    public function buscarTasas(Request $request)
    {
        $categoria = $request->query('categoria');
        $monto = $request->query('monto');
        $plazo = $request->query('plazo');
        
        $query = Tasa::query();
        
        if (!empty($categoria) && $categoria !== 'todos') {
            $query->where('categoria_estandarizada', $categoria);
        }
        
        if (!empty($monto) && is_numeric($monto)) {
            $query->where(function($q) use ($monto) {
                $q->where('monto_maximo', '>=', $monto)
                  ->where(function($q2) use ($monto) {
                      $q2->where('monto_minimo', '<=', $monto)
                         ->orWhereNull('monto_minimo');
                  });
            });
        }
        
        if (!empty($plazo) && is_numeric($plazo)) {
            $query->where(function($q) use ($plazo) {
                $q->where('plazo_maximo', '>=', $plazo)
                  ->where(function($q2) use ($plazo) {
                      $q2->where('plazo_minimo', '<=', $plazo)
                         ->orWhereNull('plazo_minimo');
                  });
            });
        }
        
        // Poner los valores null de tasa_interes_anual al final, y ordenar el resto de menor a mayor
        $tasas = $query->orderByRaw('tasa_interes_anual IS NULL ASC, tasa_interes_anual ASC')->get();
        
        return response()->json($tasas, 200);
    }
}