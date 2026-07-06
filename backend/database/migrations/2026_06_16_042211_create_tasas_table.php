<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
public function up(): void
    {
        Schema::create('tasas', function (Blueprint $table) {
            $table->id();
            $table->string('banco_nombre');
            $table->string('nombre_comercial');
            $table->string('categoria_estandarizada')->nullable();
            $table->decimal('tasa_interes_anual', 8, 2)->nullable();
            $table->decimal('monto_minimo', 15, 2)->nullable();
            $table->decimal('monto_maximo', 15, 2)->nullable();
            $table->integer('plazo_minimo')->nullable(); // En meses
            $table->integer('plazo_maximo')->nullable(); // En meses
            $table->text('condiciones_especiales')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('tasas');
    }
};
