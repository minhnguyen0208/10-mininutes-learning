<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SpeechSession extends Model
{
    protected $fillable = [
        'user_id',
        'topic',
        'summary',
        'raw_transcript'
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
