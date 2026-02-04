<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AlgorithmLesson extends Model
{
    protected $fillable = [
        'pattern',
        'concept',
        'approach',
        'examples',
        'complexity_analysis',
        'tips'
    ];

    protected $casts = [
        'examples' => 'array',
        'tips' => 'array'
    ];
}
