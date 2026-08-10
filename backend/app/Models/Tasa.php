<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Tasa extends Model
{
    protected $fillable = [
        'active',
        'banco_nombre',
        'nombre_comercial',
        'categoria_estandarizada',
        'tasa_interes_anual',
        'tasa_tipo',
        'monto_minimo',
        'monto_maximo',
        'plazo_minimo',
        'plazo_maximo',
        'condiciones_especiales',
        'url_origen',
        'tipo_pagina',
    ];

    protected $casts = [
        'active' => 'boolean',
        'tasa_interes_anual' => 'float',
        'monto_minimo' => 'float',
        'monto_maximo' => 'float',
        'plazo_minimo' => 'integer',
        'plazo_maximo' => 'integer',
    ];
}