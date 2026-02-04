<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\AlgorithmLesson;
use App\Services\GeminiService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

class ContentController extends Controller
{
    protected $gemini;

    public function __construct(GeminiService $gemini)
    {
        $this->gemini = $gemini;
    }

    public function generate(Request $request)
    {
        $validated = $request->validate([
            'email' => 'required|email',
            'type' => 'required|string|in:english,leetcode',
            'refresh' => 'nullable|boolean',
        ]);

        $user = User::where('email', $validated['email'])->firstOrFail();

        $cacheKey = "generate_{$validated['type']}_{$user->level}_{$user->stack}";

        if ($request->refresh) {
            Cache::forget($cacheKey);
        }

        $isCached = Cache::has($cacheKey);
        $isBeta = env('APP_BETA', false);

        // Limit check: Only block if we are actually going to generate NEW content
        if (!$isCached && !$user->is_premium && !$user->is_master && !$isBeta && $user->generation_count >= 3) {
            return response()->json([
                'error' => 'Generation limit reached',
                'limit_reached' => true,
                'message' => 'Generation limit reached (3/3). Please upgrade to Premium for unlimited access!'
            ], 403);
        }

        $content = Cache::remember($cacheKey, now()->addHours(24), function () use ($validated, $user) {
            // Increment count only when we actually call the AI
            $user->increment('generation_count');
            
            if ($validated['type'] === 'english') {
                return $this->gemini->generateEnglishDialogue($user->level, $user->stack);
            } else {
                return $this->gemini->generateLeetCodeProblem($user->level, $user->stack);
            }
        });

        if (!$content) {
            return response()->json(['error' => 'Failed to generate content'], 500);
        }

        return response()->json($content);
    }

    public function generateImage(Request $request)
    {
        $validated = $request->validate([
            'prompt' => 'required|string',
        ]);

        $prompt = $validated['prompt'];
        $cacheKey = "image_" . md5($prompt);

        $imageData = Cache::remember($cacheKey, now()->addHours(24), function () use ($prompt) {
            return $this->gemini->generateImage($prompt);
        });

        if (!$imageData) {
            return response()->json(['error' => 'Failed to generate image'], 500);
        }

        return response()->json(['image_data' => $imageData]);
    }

    public function getPatternLesson(Request $request)
    {
        $validated = $request->validate([
            'pattern' => 'required|string',
        ]);

        $pattern = $validated['pattern'];
        $cacheKey = "pattern_lesson_" . str_replace(' ', '_', strtolower($pattern));

        $lesson = Cache::remember($cacheKey, now()->addDays(30), function () use ($pattern) {
            // 1. Check database first
            $dbLesson = AlgorithmLesson::where('pattern', $pattern)->first();
            if ($dbLesson) {
                return $dbLesson;
            }

            // 2. Not in DB, generate with AI
            $aiResult = $this->gemini->generatePatternLesson($pattern);
            if (!$aiResult) return null;

            // 3. Save to DB for global sharing
            return AlgorithmLesson::create([
                'pattern' => $aiResult['pattern'] ?? $pattern,
                'concept' => $aiResult['concept'],
                'approach' => $aiResult['approach'],
                'examples' => $aiResult['examples'],
                'complexity_analysis' => $aiResult['complexity_analysis'],
                'tips' => $aiResult['tips'],
            ]);
        });

        if (!$lesson) {
            return response()->json(['error' => 'Failed to generate pattern lesson'], 500);
        }

        return response()->json($lesson);
    }

    public function lookup(Request $request)
    {
        $validated = $request->validate([
            'word' => 'required|string',
        ]);

        $word = strtolower(trim($validated['word']));

        // 1. Check Database Cache
        $cached = \App\Models\VocabularyCache::where('word', $word)->first();
        if ($cached) {
            return response()->json([
                'word' => $cached->word,
                'definition' => $cached->definition,
                'phonetic' => $cached->phonetic,
                'example' => $cached->example,
                'type' => $cached->type,
                'synonyms' => $cached->synonyms ?? [], // Fixed: Ensure array even for old records
                'image_data' => Cache::get("vocab_image_{$word}")
            ]);
        }

        // 2. Generate with AI
        $data = $this->gemini->lookupVocabulary($word);
        if (!$data) {
            return response()->json(['error' => 'Failed to lookup vocabulary'], 500);
        }

        // 3. Save to Database
        \App\Models\VocabularyCache::create([
            'word' => $word,
            'definition' => $data['definition'],
            'phonetic' => $data['phonetic'] ?? '',
            'example' => $data['example'] ?? '',
            'type' => $data['type'] ?? 'noun',
            'synonyms' => $data['synonyms'] ?? [],
        ]);

        // Note: Image generation moved to frontend/separate lazy call for better script speed
        return response()->json($data);
    }
    public function getYoutubeTranscript(Request $request)
    {
        $validated = $request->validate([
            'url' => 'required|url',
        ]);

        $url = $validated['url'];
        $videoId = null;

        // Extract Video ID
        if (preg_match('%(?:youtube(?:-nocookie)?\.com/(?:[^/]+/.+/|(?:v|e(?:mbed)?)/|.*[?&]v=)|youtu\.be/)([^"&?/ ]{11})%i', $url, $match)) {
            $videoId = $match[1];
        }

        if (!$videoId) {
            return response()->json(['error' => 'Invalid YouTube URL'], 400);
        }

        $cacheKey = "youtube_transcript_{$videoId}";

        $transcriptData = Cache::remember($cacheKey, now()->addDays(7), function () use ($videoId) {
            try {
                if (!class_exists(\GuzzleHttp\Psr7\HttpFactory::class)) {
                     throw new \Exception('GuzzleHttp\Psr7\HttpFactory not found.');
                }
                
                $httpFactory = new \GuzzleHttp\Psr7\HttpFactory();
                $client = new \GuzzleHttp\Client();
                
                $fetcher = new \MrMySQL\YoutubeTranscript\TranscriptListFetcher(
                    $client,
                    $httpFactory,
                    $httpFactory
                );

                $transcriptList = $fetcher->fetch($videoId);
                
                $transcript = null;
                try {
                    $transcript = $transcriptList->findManuallyCreatedTranscript(['en']);
                } catch (\MrMySQL\YoutubeTranscript\Exception\NoTranscriptFoundException $e) {
                    try {
                        $transcript = $transcriptList->findGeneratedTranscript(['en']);
                    } catch (\MrMySQL\YoutubeTranscript\Exception\NoTranscriptFoundException $e2) {
                        return null; // No English transcript found
                    }
                }

                if ($transcript) {
                    return $transcript->fetch();
                }

                return null;

            } catch (\Exception $e) {
                // Log error but don't crash
                 \Illuminate\Support\Facades\Log::error("YouTube Transcript Error: " . $e->getMessage());
                return null;
            }
        });

        if (!$transcriptData) {
            return response()->json(['error' => 'No English transcript found for this video.'], 404);
        }

        return response()->json([
            'video_id' => $videoId,
            'transcript' => $transcriptData
        ]);
    }
}
