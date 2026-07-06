<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\CreditProductController;
use App\Http\Controllers\TasaController;
use App\Http\Controllers\AmortizationController;

Route::get('/calcular', [AmortizationController::class, 'calculate']);

// routes/api.php rutas publicas para obtener tasas y productos
Route::get('/tasas/buscar', [TasaController::class, 'buscarTasas']);
Route::get('/productos', [TasaController::class, 'buscarTasas']);

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

// Rutas POST protegidas para el scraper
Route::middleware('api.token')->group(function () {
    Route::post('/tasas/batch', [TasaController::class, 'guardarBatch']);
});

