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
        Schema::create('algorithm_lessons', function (Blueprint $table) {
            $table->id();
            $table->string('pattern')->unique();
            $table->text('concept');
            $table->text('approach');
            $table->json('examples');
            $table->text('complexity_analysis');
            $table->json('tips');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('algorithm_lessons');
    }
};
