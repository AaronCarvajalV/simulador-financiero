<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Tasa extends Model
{
    protected $fillable = [
        'banco_nombre',
        'nombre_comercial',
        'categoria_estandarizada',
        'tasa_interes_anual',
        'monto_minimo',
        'monto_maximo',
        'plazo_minimo',
        'plazo_maximo',
        'condiciones_especiales'
    ];

    // Solo casteamos tasa_interes_anual que siempre tiene valor
    protected $casts = [
        'tasa_interes_anual' => 'float',
    ];
}