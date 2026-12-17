<?php

namespace App\Http\Controllers\Api\Instructor;

use App\Http\Controllers\Controller;
use App\Http\Requests\Instructor\ApplicationRequest;
use App\Http\Resources\Instructor\ApplicationResource;
use App\Models\Instructor;
use App\Models\InstructorApplication;
use App\Services\Instructor\Uploads;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

// Keep the instructor account separate from the single professional application.
class ApplicationController extends Controller
{
    public function show(Request $request)
    {
        $application = $request->user()->application;

        return [
            'success' => true,
            'data' => $application ? new ApplicationResource($application) : ['approval_status' => 'incomplete'],
        ];
    }

    public function store(ApplicationRequest $request, Uploads $uploads)
    {
        $owner = $request->user();
        // Lock the account before checking for a competing submission.
        $documents = ['cv' => null, 'certificates' => []];
        $application = $uploads->save($request->validated(), $documents, function ($data) use ($owner) {
            Instructor::lockForUpdate()->findOrFail($owner->id);
            abort_if($owner->application()->exists(), 409, 'Application already exists.');

            return $owner->application()->create($data)->refresh();
        }, 'local');

        return response()->json(['success' => true, 'data' => new ApplicationResource($application)], 201);
    }

    public function update(ApplicationRequest $request, Uploads $uploads)
    {
        return DB::transaction(function () use ($request, $uploads) {
            $application = $this->rejected($request);
            $documents = ['cv' => $application->cv, 'certificates' => $application->certificates];
            $uploads->save($request->validated(), $documents, fn ($data) => $application->update($data), 'local');

            return ['success' => true, 'data' => new ApplicationResource($application)];
        });
    }

    public function resubmit(Request $request)
    {
        $request->validate([
            'approval_status' => 'missing', 'reviewed_at' => 'missing', 'rejection_reason' => 'missing',
            'submitted_at' => 'missing', 'instructor_id' => 'missing',
        ]);

        return DB::transaction(function () use ($request) {
            $application = $this->rejected($request);
            // Resubmit the same row and clear the previous review.
            $application->approval_status = 'pending';
            $application->submitted_at = now();
            $application->rejection_reason = null;
            $application->reviewed_at = null;
            $application->save();

            return ['success' => true, 'data' => new ApplicationResource($application)];
        });
    }

    private function rejected(Request $request): InstructorApplication
    {
        $application = $request->user()->application()->lockForUpdate()->firstOrFail();
        abort_unless($application->approval_status === 'rejected', 409, 'Only rejected applications can be changed.');

        return $application;
    }

    public function downloadDocument(Request $request, string $document, ?int $index = null)
    {
        $application = $request->user()->application()->firstOrFail();
        $path = match ($document) {
            'cv' => $index === null ? $application->cv : null,
            'certificates' => $index !== null ? ($application->certificates[$index] ?? null) : null,
            default => null
        };
        // Never accept a file path from the browser.
        $folder = 'instructor/'.$request->user()->id.'/'.$document.'/';
        abort_unless(is_string($path) && str_starts_with($path, $folder), 404);
        $filename = substr($path, strlen($folder));
        abort_unless(preg_match('/^[a-zA-Z0-9]+\.(pdf|jpg|jpeg|png)$/D', $filename), 404);
        abort_unless(Storage::disk('local')->exists($path), 404);

        return Storage::disk('local')->download($path, $document.'.'.pathinfo($path, PATHINFO_EXTENSION), ['Cache-Control' => 'private, no-store']);
    }
}
