<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class DailyLesson extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'date',
        'topic',
        'vocab_list',
        'grammar_point',
        'narrative_context',
        'narrative_context_vi',
    ];

    protected $casts = [
        'vocab_list' => 'array',
        'grammar_point' => 'array',
        'date' => 'date',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
