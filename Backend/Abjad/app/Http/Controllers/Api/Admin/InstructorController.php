<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Enrollment;
use App\Models\Instructor;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class InstructorController extends Controller
{
    public function instructors(Request $request)
    {
        $data = $this->filters($request);
        $studentCount = DB::table('enrollments')->join('courses', 'courses.id', '=', 'enrollments.course_id')
            ->whereNull('courses.deleted_at')->whereColumn('courses.instructor_id', 'instructors.id')
            ->selectRaw('COUNT(DISTINCT enrollments.user_id)');
        $query = Instructor::with('application')->withCount('courses')->withAvg('reviews', 'instructor_rating')
            ->addSelect(['enrolled_students_count' => $studentCount]);
        if (! empty($data['search'])) {
            $query->where(fn ($q) => $q->where('name', 'like', '%'.$data['search'].'%')->orWhere('email', 'like', '%'.$data['search'].'%'));
        }
        if (isset($data['status'])) {
            $query->where('status', $data['status']);
        }
        if (isset($data['approval_status'])) {
            $query->whereRelation('application', 'approval_status', $data['approval_status']);
        }
        if (isset($data['date_from'])) {
            $query->whereDate('created_at', '>=', $data['date_from']);
        }
        if (isset($data['date_to'])) {
            $query->whereDate('created_at', '<=', $data['date_to']);
        }
        $query->orderBy($data['sort_by'] ?? 'created_at', $data['sort_dir'] ?? 'desc')->orderBy('id');

        return response()->json(['success' => true, 'data' => $query->paginate($data['per_page'] ?? 10)->withQueryString()]);
    }

    public function instructor(Instructor $instructor)
    {
        $instructor->loadCount('courses')->loadAvg('reviews', 'instructor_rating');
        $instructor->enrolled_students_count = Enrollment::whereHas('course', fn ($q) => $q->where('instructor_id', $instructor->id))
            ->distinct()->count('user_id');

        return response()->json(['success' => true, 'data' => $instructor->load('application')]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:100',
            'email' => 'required|email|max:255|unique:users,email|unique:instructors,email|unique:admins,email',
            'password' => 'required|string|min:8|confirmed',
            'phone' => 'required|string|max:30',
            'specialization' => 'required|string|max:255',
            'qualification' => 'required|string|max:255',
            'experience_years' => 'sometimes|integer|min:0',
            'cv' => 'required|string|max:255',
            'certificates' => 'required|array',
            'certificates.*' => 'string|max:500',
            'bio' => 'nullable|string',
            'nationality' => 'nullable|string|max:100',
            'image' => 'nullable|string|max:255',
            'status' => 'sometimes|in:active,suspended',
        ]);
        $instructor = new Instructor($data);
        $instructor->email = $data['email'];
        $instructor->password = $data['password'];

        $instructor->status = $data['status'] ?? 'active';
        DB::transaction(function () use ($instructor, $data) {
            $instructor->save();
            $instructor->application()->create($data);
        });

        return response()->json(['success' => true, 'data' => $instructor->fresh('application')], 201);
    }

    public function updateInstructor(Request $request, Instructor $instructor)
    {
        $data = $request->validate([
            'name' => 'sometimes|required|string|max:100',
            'email' => ['sometimes', 'required', 'email', 'max:255',
                Rule::unique('instructors', 'email')->ignore($instructor->id),
                'unique:users,email',
                'unique:admins,email',
            ],
            'password' => 'sometimes|required|string|min:8|confirmed',
            'phone' => 'sometimes|required|string|max:30',
            'specialization' => 'sometimes|required|string|max:255',
            'qualification' => 'sometimes|required|string|max:255',
            'experience_years' => 'sometimes|integer|min:0',
            'cv' => 'sometimes|required|string|max:255',
            'certificates' => 'sometimes|required|array',
            'certificates.*' => 'string|max:500',
            'bio' => 'nullable|string',
            'nationality' => 'nullable|string|max:100',
            'image' => 'nullable|string|max:255',
            'status' => 'sometimes|required|in:active,suspended',
        ]);
        $instructor->fill($data);
        foreach (['email', 'password', 'status'] as $field) {
            if (array_key_exists($field, $data)) {
                $instructor->$field = $data[$field];
            }
        }
        DB::transaction(function () use ($instructor, $data) {
            $instructor->save();
            $professional = collect($data)->only(['specialization', 'qualification', 'experience_years', 'cv', 'certificates'])->all();
            if ($professional) {
                $instructor->application()->firstOrFail()->update($professional);
            }
        });

        return response()->json(['success' => true, 'data' => $instructor->load('application')]);
    }

    public function destroy(Instructor $instructor)
    {
        if ($instructor->courses()->exists() || $instructor->instructorEarnings()->exists() || $instructor->withdrawals()->exists()) {
            return response()->json(['success' => false, 'message' => 'Instructor has course or payment history. Suspend the account instead.'], 409);
        }
        $instructor->delete();

        return response()->noContent();
    }

    private function filters(Request $request): array
    {
        return $request->validate([
            'search' => 'nullable|string|max:200',
            'status' => 'nullable|in:active,suspended',
            'approval_status' => 'nullable|in:pending,approved,rejected',
            'date_from' => 'nullable|date',
            'date_to' => 'nullable|date|after_or_equal:date_from',
            'sort_by' => 'nullable|in:id,name,email,created_at',
            'sort_dir' => 'nullable|in:asc,desc',
            'page' => 'nullable|integer|min:1',
            'per_page' => 'nullable|integer|min:1|max:100',
        ]);
    }
}
