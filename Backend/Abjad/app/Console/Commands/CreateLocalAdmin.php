<?php

namespace App\Console\Commands;

use App\Models\Admin;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class CreateLocalAdmin extends Command
{
    protected $signature = 'abjad:local-admin {email=admin@abjad.test}';

    protected $description = 'Create a development administrator without changing existing accounts';

    public function handle(): int
    {
        if (! app()->environment('local') || ! in_array(DB::connection()->getConfig('host'), ['localhost', '127.0.0.1', '::1'], true)) {
            $this->error('Only available with a local development database.');
            return self::FAILURE;
        }

        $email = strtolower(trim($this->argument('email')));
        $check = Validator::make(['email' => $email], [
            'email' => 'bail|required|email|max:255|unique:admins,email|unique:users,email|unique:instructors,email',
        ]);
        if ($check->fails()) {
            $this->error($check->errors()->first('email'));
            return self::FAILURE;
        }

        $password = $this->secret('Choose a local password (12 to 72 bytes)', false);
        if (! is_string($password) || strlen($password) < 12 || strlen($password) > 72 || trim($password) === '') {
            $this->error('Choose a password between 12 and 72 bytes.');
            return self::FAILURE;
        }
        if ($password !== $this->secret('Repeat password', false)) {
            $this->error('Passwords do not match.');
            return self::FAILURE;
        }

        $admin = new Admin(['name' => 'Local Admin']);
        $admin->email = $email;
        // The Admin model hashes the password when it is assigned.
        $admin->password = $password;
        $admin->save();
        $this->info("Created local admin: {$email}");
        return self::SUCCESS;
    }
}
