<?php

use Illuminate\Support\Facades\Route;

// SPA Fallback Route - serve index.html for all non-API routes
Route::get('/{any}', function () {
    return file_get_contents(public_path('index.html'));
})->where('any', '.*');
