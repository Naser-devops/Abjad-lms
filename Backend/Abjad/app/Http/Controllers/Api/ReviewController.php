<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Review;
use Illuminate\Http\Request;

class ReviewController extends Controller
{
    public function index(Request $request, Course $course)
    {
        $data = $request->validate(['search' => 'nullable|string|max:200', 'sort_by' => 'nullable|in:id,course_rating,instructor_rating,created_at', 'sort_dir' => 'nullable|in:asc,desc', 'page' => 'nullable|integer|min:1', 'per_page' => 'nullable|integer|min:1|max:100']);
        if ($course->status !== 'published') {
            abort(404);
        }
        $query = $course->reviews()->with('user:id,name,image');
        if (! empty($data['search'])) {
            $query->where('comment', 'like', '%'.$data['search'].'%');
        }
        $query->orderBy($data['sort_by'] ?? 'created_at', $data['sort_dir'] ?? 'desc')->orderBy('id');

        return response()->json(['success' => true, 'data' => $query->paginate($data['per_page'] ?? 10)->withQueryString(), 'ratings' => ['course' => $course->reviews()->avg('course_rating'), 'instructor' => $course->reviews()->avg('instructor_rating')]]);
    }

    public function show(Course $course, Review $review)
    {
        abort_unless($course->status === 'published' && $review->course_id === $course->id, 404);

        return response()->json(['success' => true, 'data' => $review->load('user:id,name,image')]);
    }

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
        $review->save();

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
