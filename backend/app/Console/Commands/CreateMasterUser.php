<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;

class CreateMasterUser extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'user:master {email}';
    protected $description = 'Set a user as a master account';

    public function handle()
    {
        $email = $this->argument('email');
        $user = \App\Models\User::firstOrCreate(['email' => $email]);
        $user->is_master = true;
        $user->save();

        $this->info("User {$email} is now a master account!");
    }
}
