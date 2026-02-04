<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SavedContent;
use App\Models\User;
use Illuminate\Http\Request;

class LibraryController extends Controller
{
    public function index(Request $request)
    {
        $validated = $request->validate([
            'email' => 'required|email',
        ]);

        $user = User::where('email', $validated['email'])->firstOrFail();
        
        $items = $user->savedContents()->latest()->get();

        return response()->json($items);
    }

    public function save(Request $request)
    {
        $validated = $request->validate([
            'email' => 'required|email',
            'type' => 'required|string',
            'title' => 'required|string',
            'content' => 'required|array',
        ]);

        $user = User::where('email', $validated['email'])->firstOrFail();

        // Check for duplicate (especially for 'Vocab' items)
        $existing = $user->savedContents()
            ->where('type', $validated['type'])
            ->where('title', $validated['title'])
            ->first();

        if ($existing) {
            $existing->update(['content' => $validated['content']]);
            return response()->json($existing, 200);
        }

        // Check limit
        if (!$user->is_premium && !$user->is_master && $user->savedContents()->count() >= 3) {
            return response()->json([
                'error' => 'Limit reached',
                'message' => 'You have reached the limit of 3 saved items. Go Premium for unlimited storage!'
            ], 403);
        }

        $savedItem = $user->savedContents()->create([
            'type' => $validated['type'],
            'title' => $validated['title'],
            'content' => $validated['content'],
        ]);

        return response()->json($savedItem, 201);
    }
}
