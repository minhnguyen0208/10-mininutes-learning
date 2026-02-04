<?php
require 'vendor/autoload.php';
$app = require_once 'bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use Illuminate\Support\Facades\Http;

$apiKey = config('services.gemini.key');
$models = [
    'gemini-2.5-flash-image',
    'gemini-2.0-flash-exp-image-generation',
    'gemini-2.0-flash',
    'gemini-2.0-flash-exp',
    'gemini-3-flash-preview',
    'gemini-1.5-flash'
];

foreach ($models as $m) {
    echo "Testing $m...\n";
    $url = "https://generativelanguage.googleapis.com/v1beta/models/$m:generateContent";
    
    $payload = [
        'contents' => [['parts' => [['text' => 'Generate a simple 100x100 pixel solid red square image.']]]],
        'generationConfig' => ['responseMimeType' => 'application/json']
    ];
    
    // Add modalities if it's a multimodal model
    if (str_contains($m, '2.0') || str_contains($m, '2.5') || str_contains($m, '3')) {
        $payload['generationConfig']['responseModalities'] = ['IMAGE'];
    }

    $response = Http::withHeaders(['x-goog-api-key' => $apiKey])->post($url, $payload);
    
    echo "Status: " . $response->status() . "\n";
    if ($response->failed()) {
        $body = json_decode($response->body(), true);
        echo "Error: " . ($body['error']['message'] ?? $response->body()) . "\n";
    } else {
        echo "Success! \n";
        $data = $response->json();
        $parts = $data['candidates'][0]['content']['parts'] ?? [];
        foreach ($parts as $p) {
            if (isset($p['inlineData'])) {
                echo "Found IMAGE data! Mime: " . $p['inlineData']['mimeType'] . "\n";
            } else if (isset($p['text'])) {
                echo "Text response: " . substr($p['text'], 0, 100) . "...\n";
            }
        }
    }
    echo "-------------------\n";
}
