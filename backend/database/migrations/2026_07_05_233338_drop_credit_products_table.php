<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::dropIfExists('credit_products');
    }

    public function down(): void
    {
        Schema::create('credit_products', function ($table) {
            $table->id();
            $table->string('banco_nombre');
            $table->string('tipo_credito');
            $table->decimal('tasa_interes_anual', 5, 2);
            $table->decimal('monto_minimo', 12, 2)->default(0);
            $table->decimal('monto_maximo', 12, 2);
            $table->integer('plazo_minimo');
            $table->integer('plazo_maximo');
            $table->text('requisitos_clave')->nullable();
            $table->timestamps();
        });
    }
};