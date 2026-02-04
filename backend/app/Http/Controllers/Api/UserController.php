<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;

class UserController extends Controller
{
    public function onboard(Request $request)
    {
        $validated = $request->validate([
            'email' => 'required|email',
            'level' => 'required|string',
            'stack' => 'required|string',
        ]);

        $user = User::updateOrCreate(
            ['email' => $validated['email']],
            [
                'level' => $validated['level'],
                'stack' => $validated['stack'],
            ]
        );

        return response()->json($user);
    }

    public function upgrade(Request $request)
    {
        $validated = $request->validate([
            'email' => 'required|email',
        ]);

        $user = User::where('email', $validated['email'])->firstOrFail();
        $user->is_premium = true;
        $user->save();

        return response()->json($user);
    }
}
