<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class VocabularyCache extends Model
{
    protected $table = 'vocabulary_cache';
    protected $fillable = ['word', 'definition', 'phonetic', 'type', 'example', 'synonyms'];

    protected $casts = [
        'synonyms' => 'json',
    ];
}
