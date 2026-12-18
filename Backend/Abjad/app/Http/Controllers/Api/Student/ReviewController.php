<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Review;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;

class ReviewController extends Controller
{
    public function store(Request $request, Course $course)
    {
        if ($course->status !== 'published') {
            abort(404);
        }
        $studentId = $request->user()->id;
        if (! $course->enrollments()->where('user_id', $studentId)->exists()) {
            abort(403);
        }
        if ($course->reviews()->where('user_id', $studentId)->exists()) {
            return response()->json(['success' => false, 'message' => 'Already reviewed.'], 409);
        }
        $data = $request->validate(['course_rating' => 'required|integer|between:1,5', 'instructor_rating' => 'required|integer|between:1,5', 'comment' => 'nullable|string|max:5000']);
        $review = new Review($data);
        $review->user_id = $studentId;
        $review->course_id = $course->id;
        try {
            $review->save();
        } catch (UniqueConstraintViolationException $e) {
            // Another submission can win the unique (user_id, course_id) race.
            if (! $course->reviews()->where('user_id', $studentId)->exists()) {
                throw $e;
            }

            return response()->json(['success' => false, 'message' => 'Already reviewed.'], 409);
        }

        return response()->json(['success' => true, 'data' => $review], 201);
    }

    public function update(Request $request, Review $review)
    {
        abort_unless($review->user_id === $request->user()->id, 403);
        $review->update($request->validate(['course_rating' => 'sometimes|required|integer|between:1,5', 'instructor_rating' => 'sometimes|required|integer|between:1,5', 'comment' => 'nullable|string|max:5000']));

        return response()->json(['success' => true, 'data' => $review]);
    }

    public function destroy(Request $request, Review $review)
    {
        abort_unless($review->user_id === $request->user()->id, 403);
        $review->delete();

        return response()->noContent();
    }
}
