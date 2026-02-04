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
        Schema::table('daily_lessons', function (Blueprint $table) {
            $table->json('grammar_point')->nullable()->after('vocab_list');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('daily_lessons', function (Blueprint $table) {
            $table->dropColumn('grammar_point');
        });
    }
};
