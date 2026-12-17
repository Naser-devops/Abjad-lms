<?php

namespace App\Http\Controllers\Api\Instructor;

use App\Http\Controllers\Controller;
use App\Http\Requests\Instructor\ProfileRequest;
use App\Http\Resources\Instructor\ProfileResource;
use App\Services\Instructor\Uploads;
use Illuminate\Http\Request;

// Update account details without exposing authentication or review fields.
class ProfileController extends Controller
{
    public function show(Request $request)
    {
        return ['success' => true, 'data' => new ProfileResource($request->user())];
    }

    public function update(ProfileRequest $request, Uploads $uploads)
    {
        $user = $request->user();
        // Professional documents are managed separately on the application.
        $uploads->save($request->validated(), ['image' => $user->image], fn ($data) => $user->update($data));

        return $this->show($request);
    }
}
