<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class AmortizationController extends Controller
{
    public function calculate(Request $request)
    {
        // Validación robusta de inputs
        $validator = Validator::make($request->all(), [
            'capital' => 'required|numeric|min:100|max:10000000',
            'periodos' => 'required|integer|min:1|max:360',
            'tasa' => 'required|numeric|min:0|max:100',
            'gracia' => 'nullable|integer|min:0|max:12',
            'frecuencia' => 'nullable|string|in:semanal,quincenal,mensual,bimestral,trimestral,semestral,anual',
        ], [
            'capital.required' => 'El capital es obligatorio.',
            'capital.numeric' => 'El capital debe ser un número.',
            'capital.min' => 'El capital mínimo es $100.',
            'capital.max' => 'El capital máximo es $10,000,000.',
            'periodos.required' => 'El número de periodos es obligatorio.',
            'periodos.integer' => 'Los periodos deben ser un número entero.',
            'periodos.min' => 'El número mínimo de periodos es 1.',
            'periodos.max' => 'El número máximo de periodos es 360 (30 años).',
            'tasa.required' => 'La tasa de interés es obligatoria.',
            'tasa.numeric' => 'La tasa debe ser un número.',
            'tasa.min' => 'La tasa mínima es 0%.',
            'tasa.max' => 'La tasa máxima es 100%.',
            'gracia.integer' => 'Los periodos de gracia deben ser un número entero.',
            'gracia.min' => 'Los periodos de gracia no pueden ser negativos.',
            'gracia.max' => 'El máximo de periodos de gracia es 12.',
            'frecuencia.in' => 'La frecuencia debe ser: semanal, quincenal, mensual, bimestral, trimestral, semestral o anual.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'error' => 'Validación fallida',
                'detalles' => $validator->errors()
            ], 422);
        }

        $capital = (float)$request->input('capital');
        $periodos_amortizacion = (int)$request->input('periodos');
        $tasa_ingresada = (float)$request->input('tasa');
        $gracia = (int)$request->input('gracia', 0);
        $frecuencia = $request->input('frecuencia', 'mensual');

        // Definimos cuántos periodos hay en un año según la frecuencia elegida
        $divisor_anual = 12; // Por defecto es mensual
        switch ($frecuencia) {
            case 'semanal': $divisor_anual = 52; break;
            case 'quincenal': $divisor_anual = 24; break;
            case 'mensual': $divisor_anual = 12; break;
            case 'bimestral': $divisor_anual = 6; break;
            case 'trimestral': $divisor_anual = 4; break;
            case 'semestral': $divisor_anual = 2; break;
            case 'anual': $divisor_anual = 1; break;
        }

        $periodos_totales = $periodos_amortizacion + $gracia;
        
        $tasa_anual = $tasa_ingresada / 100;
        // El secreto: dividimos la tasa anual para la frecuencia real
        $tasa_periodo = $tasa_anual / $divisor_anual; 

        // --- 1. MATEMÁTICA DEL SISTEMA FRANCÉS ---
        $saldo_f = $capital;
        $tabla_frances = [];
        $total_pagar_f = 0;

        if ($tasa_periodo > 0) {
            $cuota_exacta_f = $saldo_f * ($tasa_periodo * pow(1 + $tasa_periodo, $periodos_amortizacion)) / (pow(1 + $tasa_periodo, $periodos_amortizacion) - 1);
        } else {
            $cuota_exacta_f = $saldo_f / $periodos_amortizacion;
        }
        
        $cuota_fija_amortizar_f = round($cuota_exacta_f, 2);

        for ($i = 1; $i <= $periodos_totales; $i++) {
            $interes_f = round($saldo_f * $tasa_periodo, 2);

            if ($i <= $gracia) {
                $cuota_f = $interes_f;
                $amortizacion_f = 0;
            } else {
                if ($i == $periodos_totales) {
                    $cuota_f = $saldo_f + $interes_f;
                    $amortizacion_f = $saldo_f;
                } else {
                    $cuota_f = $cuota_fija_amortizar_f;
                    $amortizacion_f = $cuota_f - $interes_f;
                }
                $saldo_f -= $amortizacion_f;
            }

            $total_pagar_f += $cuota_f;
            $tabla_frances[] = [
                'periodo' => $i,
                'tipo' => $i <= $gracia ? 'Gracia' : 'Amortización',
                'cuota' => round($cuota_f, 2),
                'interes' => round($interes_f, 2),
                'amortizacion' => round($amortizacion_f, 2),
                'saldo' => round(abs($saldo_f), 2)
            ];
        }

        // --- 2. MATEMÁTICA DEL SISTEMA ALEMÁN ---
        $saldo_a = $capital;
        $tabla_aleman = [];
        $total_pagar_a = 0;
        $primera_cuota_a = 0;
        
        $amortizacion_constante_a = $capital / $periodos_amortizacion;

        for ($i = 1; $i <= $periodos_totales; $i++) {
            $interes_a = round($saldo_a * $tasa_periodo, 2);

            if ($i <= $gracia) {
                $cuota_a = $interes_a;
                $amortizacion_a = 0;
            } else {
                if ($i == $periodos_totales) {
                    $cuota_a = $saldo_a + $interes_a;
                    $amortizacion_a = $saldo_a;
                } else {
                    $amortizacion_a = round($amortizacion_constante_a, 2);
                    $cuota_a = $amortizacion_a + $interes_a;
                }
                
                if ($i == ($gracia + 1)) {
                    $primera_cuota_a = $cuota_a;
                }
                
                $saldo_a -= $amortizacion_a;
            }

            $total_pagar_a += $cuota_a;
            $tabla_aleman[] = [
                'periodo' => $i,
                'tipo' => $i <= $gracia ? 'Gracia' : 'Amortización',
                'cuota' => round($cuota_a, 2),
                'interes' => round($interes_a, 2),
                'amortizacion' => round($amortizacion_a, 2),
                'saldo' => round(abs($saldo_a), 2)
            ];
        }

        // --- 3. RESPUESTA UNIFICADA ---
        return response()->json([
            'parametros' => [
                'capital_inicial' => (float)$capital,
                'frecuencia' => ucfirst($frecuencia),
                'periodos_amortizacion' => (int)$periodos_amortizacion,
                'periodos_gracia' => (int)$gracia,
                'periodos_totales' => (int)$periodos_totales,
                'tasa_anual_aplicada' => $tasa_ingresada . '%',
            ],
            'frances' => [
                'cuota_regular' => $cuota_fija_amortizar_f,
                'total_pagar' => round($total_pagar_f, 2),
                'tabla' => $tabla_frances
            ],
            'aleman' => [
                'primera_cuota' => round($primera_cuota_a, 2),
                'ultima_cuota' => round($cuota_a, 2),
                'total_pagar' => round($total_pagar_a, 2),
                'tabla' => $tabla_aleman
            ]
        ]);
    }
}