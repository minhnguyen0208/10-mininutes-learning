<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\DailyLesson;
use App\Services\GeminiService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class DailyLessonController extends Controller
{
    protected $gemini;

    public function __construct(GeminiService $gemini)
    {
        $this->gemini = $gemini;
    }

    public function getDailyLesson(Request $request)
    {
        $validated = $request->validate([
            'email' => 'required|email',
            'date' => 'required|date_format:Y-m-d',
        ]);

        $user = User::where('email', $validated['email'])->firstOrFail();
        $date = $validated['date'];

        // 1. Check if lesson already exists in DB
        $lesson = DailyLesson::where('user_id', $user->id)
            ->whereDate('date', $date)
            ->first();

        if ($lesson) {
            return response()->json($lesson);
        }

        // 2. Limit check for generating NEW content
        // (Similar to ContentController generate method)
        $isBeta = env('APP_BETA', false);
        if (!$user->is_premium && !$user->is_master && !$isBeta && $user->generation_count >= 3) {
            return response()->json([
                'error' => 'Generation limit reached',
                'limit_reached' => true,
                'message' => 'Generation limit reached (3/3). Please upgrade to Premium for unlimited access!'
            ], 403);
        }

        // 3. Generate new content using Gemini
        try {
            $content = $this->gemini->generateDailyLesson($user->level, $user->stack);

            if (!$content) {
                return response()->json(['error' => 'Failed to generate content'], 500);
            }

            // 4. Increment user generation count
            $user->increment('generation_count');

            // 5. Save to DB with race condition protection
            try {
                $lesson = DailyLesson::create([
                    'user_id' => $user->id,
                    'date' => $date,
                    'topic' => $content['topic'],
                    'vocab_list' => $content['vocab_list'],
                    'grammar_point' => $content['grammar_point'] ?? null,
                    'narrative_context' => $content['narrative_context'],
                    'narrative_context_vi' => $content['narrative_context_vi'],
                ]);
            } catch (\Illuminate\Database\QueryException $e) {
                // If it was created between our check and save (race condition)
                if ($e->getCode() == '23000') { // SQLSTATE for unique constraint violation
                    Log::warning("Daily lesson race condition detected for user_id: {$user->id}, date: {$date}. Attempting to retrieve existing lesson.");
                    $lesson = DailyLesson::where('user_id', $user->id)
                        ->whereDate('date', $date)
                        ->first();
                    
                    if (!$lesson) {
                        // If we still can't find it, something else went wrong or the unique constraint was for a different reason
                        Log::error("Daily lesson race condition failed to retrieve existing lesson for user_id: {$user->id}, date: {$date}. Original error: " . $e->getMessage());
                        throw $e; 
                    }
                    Log::info("Successfully retrieved existing daily lesson after race condition for user_id: {$user->id}, date: {$date}.");
                } else {
                    Log::error("Database error during daily lesson creation for user_id: {$user->id}, date: {$date}. Error: " . $e->getMessage());
                    throw $e;
                }
            }

            return response()->json($lesson);
        } catch (\Exception $e) {
            Log::error("Failed to generate/save daily lesson for user_id: {$user->id}, date: {$date}. Error: " . $e->getMessage());
            return response()->json(['error' => 'Failed to process request'], 500);
        }
    }
}
