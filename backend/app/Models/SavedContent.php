<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SavedContent extends Model
{
    protected $fillable = [
        'user_id',
        'type',
        'title',
        'content',
    ];

    protected $casts = [
        'content' => 'json',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
