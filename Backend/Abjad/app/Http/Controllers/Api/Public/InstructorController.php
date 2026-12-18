<?php

namespace App\Http\Controllers\Api\Public;

use App\Http\Controllers\Controller;
use App\Models\Instructor;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class InstructorController extends Controller
{
    private const PROFILE_FIELDS = ['id', 'name', 'image', 'bio'];

    public function index(Request $request): JsonResponse
    {
        $data = $this->pagination($request);
        $instructors = Instructor::query()->publiclyListed()
            ->select(self::PROFILE_FIELDS)
            ->withCount(['courses as published_courses_count' => fn (Builder $courses) => $courses->where('status', 'published')])
            ->orderByDesc('published_courses_count')
            ->orderBy('name')->orderBy('id')
            ->paginate($data['per_page'] ?? 9)->withQueryString()
            ->through(fn (Instructor $instructor) => $instructor->only([...self::PROFILE_FIELDS, 'published_courses_count']));

        return response()->json(['success' => true, 'data' => $instructors]);
    }

    public function show(Request $request, string $instructor): JsonResponse
    {
        $data = $this->pagination($request);
        $profile = Instructor::query()->publiclyListed()->select(self::PROFILE_FIELDS)->findOrFail($instructor);
        $courses = $profile->courses()->where('status', 'published')
            ->select('id', 'title', 'description', 'thumbnail', 'category_id', 'level_id')
            ->with(['category:id,name', 'level:id,name'])
            ->orderByDesc('published_at')->orderByDesc('id')
            ->paginate($data['per_page'] ?? 9)->withQueryString();

        return response()->json(['success' => true, 'data' => [
            'instructor' => $profile->only(self::PROFILE_FIELDS),
            'courses' => $courses,
        ]]);
    }

    private function pagination(Request $request): array
    {
        return $request->validate([
            'page' => 'nullable|integer|min:1',
            'per_page' => 'nullable|integer|min:1|max:24',
        ]);
    }
}
