<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'email',
        'level',
        'stack',
        'is_premium',
        'is_master',
        'generation_count',
    ];

    protected $appends = ['saved_count'];

    protected function casts(): array
    {
        return [
            'is_premium' => 'boolean',
            'is_master' => 'boolean',
            'generation_count' => 'integer',
        ];
    }

    public function getSavedCountAttribute()
    {
        return $this->savedContents()->count();
    }

    public function savedContents()
    {
        return $this->hasMany(SavedContent::class);
    }

    public function speechSessions()
    {
        return $this->hasMany(SpeechSession::class);
    }
}
