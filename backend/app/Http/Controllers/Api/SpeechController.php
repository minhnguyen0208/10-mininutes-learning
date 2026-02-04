<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\SpeechSession;
use App\Services\GeminiService;
use Illuminate\Http\Request;

class SpeechController extends Controller
{
    protected $gemini;

    public function __construct(GeminiService $gemini)
    {
        $this->gemini = $gemini;
    }

    public function saveSession(Request $request)
    {
        $request->validate([
            'email' => 'required|email',
            'topic' => 'required|string',
            'turns' => 'required|array',
        ]);

        $user = User::where('email', $request->email)->firstOrFail();
        
        // Summarize conversation
        $summary = $this->gemini->summarizeSpeechSession($request->turns, $request->topic);

        $session = SpeechSession::create([
            'user_id' => $user->id,
            'topic' => $request->topic,
            'summary' => $summary,
            'raw_transcript' => json_encode($request->turns)
        ]);

        return response()->json([
            'status' => 'success',
            'summary' => $summary,
            'session_id' => $session->id
        ]);
    }

    public function getHistory(Request $request)
    {
        $request->validate([
            'email' => 'required|email',
        ]);

        $user = User::where('email', $request->email)->firstOrFail();
        
        $history = $user->speechSessions()
            ->orderBy('created_at', 'desc')
            ->limit(5)
            ->get(['topic', 'summary', 'created_at']);

        return response()->json($history);
    }
}
