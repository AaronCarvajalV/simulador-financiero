<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tasas', function (Blueprint $table) {
            if (!Schema::hasColumn('tasas', 'active')) {
                $table->boolean('active')->default(true)->after('id')->index();
            }
            if (!Schema::hasColumn('tasas', 'tipo_pagina')) {
                $table->string('tipo_pagina', 50)->nullable()->after('url_origen');
            }
        });
    }

    public function down(): void
    {
        Schema::table('tasas', function (Blueprint $table) {
            $columns = [];
            if (Schema::hasColumn('tasas', 'active')) $columns[] = 'active';
            if (Schema::hasColumn('tasas', 'tipo_pagina')) $columns[] = 'tipo_pagina';
            if (!empty($columns)) {
                $table->dropColumn($columns);
            }
        });
    }
};
