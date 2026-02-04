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
            $table->text('narrative_context_vi')->nullable()->after('narrative_context');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('daily_lessons', function (Blueprint $table) {
            $table->dropColumn('narrative_context_vi');
        });
    }
};
