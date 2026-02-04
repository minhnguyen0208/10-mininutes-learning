<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\ContentController;
use App\Http\Controllers\Api\LibraryController;
use App\Http\Controllers\Api\DailyLessonController;
use App\Http\Controllers\Api\SpeechController;

Route::post('/user/onboard', [UserController::class, 'onboard']);
Route::post('/user/upgrade', [UserController::class, 'upgrade']);

Route::post('/content/generate', [ContentController::class, 'generate']);
Route::post('/content/generate-image', [ContentController::class, 'generateImage']);
Route::get('/content/pattern-lesson', [ContentController::class, 'getPatternLesson']);
Route::get('/content/lookup', [ContentController::class, 'lookup']);
Route::get('/content/youtube-transcript', [ContentController::class, 'getYoutubeTranscript']);

Route::post('/speech/save-session', [SpeechController::class, 'saveSession']);
Route::get('/speech/history', [SpeechController::class, 'getHistory']);

Route::post('/user/save', [LibraryController::class, 'save']);
Route::get('/user/library', [LibraryController::class, 'index']);

Route::get('/daily-lesson', [DailyLessonController::class, 'getDailyLesson']);

Route::get('/config/gemini', function () {
    return response()->json(['key' => config('services.gemini.key')]);
});

// Health check endpoint for fly.io
Route::get('/health', function () {
    return response()->json(['status' => 'ok']);
});

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');
