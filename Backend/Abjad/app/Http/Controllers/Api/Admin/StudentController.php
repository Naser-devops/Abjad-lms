<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class StudentController extends Controller
{
    public function students(Request $request)
    {
        $data = $this->filters($request);
        $query = User::query()->with('level:id,name')->withCount([
            'enrollments',
            'enrollments as completed_courses_count' => fn ($q) => $q->where('status', 'completed'),
        ]);
        if (! empty($data['search'])) {
            $query->where(fn ($q) => $q->where('name', 'like', '%'.$data['search'].'%')->orWhere('email', 'like', '%'.$data['search'].'%'));
        }
        if (isset($data['status'])) {
            $query->where('status', $data['status']);
        }
        if (isset($data['level_id'])) {
            $query->where('level_id', $data['level_id']);
        }
        if (isset($data['placement_test_taken'])) {
            $query->where('placement_test_taken', $data['placement_test_taken']);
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

    public function student(User $student)
    {
        $student->load('level:id,name')->loadCount([
            'enrollments',
            'enrollments as completed_courses_count' => fn ($q) => $q->where('status', 'completed'),
        ]);

        return response()->json(['success' => true, 'data' => $student]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:100',
            'email' => 'required|email|max:255|unique:users,email|unique:instructors,email|unique:admins,email',
            'password' => 'required|string|min:8|confirmed',
            'level_id' => 'required|integer|exists:levels,id',
            'status' => 'sometimes|in:active,suspended',
            'phone' => 'nullable|string|max:30',
            'nationality' => 'nullable|string|max:100',
            'native_language' => 'nullable|string|max:100',
            'image' => 'nullable|string|max:255',
        ]);
        $student = new User($data);
        $student->email = $data['email'];
        $student->password = $data['password'];
        $student->level_id = $data['level_id'];
        $student->status = $data['status'] ?? 'active';
        $student->save();

        return response()->json(['success' => true, 'data' => $student->load('level:id,name')], 201);
    }

    public function updateStudent(Request $request, User $student)
    {
        $data = $request->validate([
            'name' => 'sometimes|required|string|max:100',
            'email' => ['sometimes', 'required', 'email', 'max:255',
                Rule::unique('users', 'email')->ignore($student->id),
                'unique:instructors,email',
                'unique:admins,email',
            ],
            'password' => 'sometimes|required|string|min:8|confirmed',
            'level_id' => 'sometimes|required|integer|exists:levels,id',
            'status' => 'sometimes|required|in:active,suspended',
            'phone' => 'nullable|string|max:30',
            'nationality' => 'nullable|string|max:100',
            'native_language' => 'nullable|string|max:100',
            'image' => 'nullable|string|max:255',
        ]);
        $student->fill($data);
        foreach (['email', 'password', 'level_id', 'status'] as $field) {
            if (array_key_exists($field, $data)) {
                $student->$field = $data[$field];
            }
        }
        $student->save();

        return response()->json(['success' => true, 'data' => $student->load('level:id,name')]);
    }

    public function destroy(User $student)
    {
        if ($student->enrollments()->exists() || $student->quizAttempts()->exists()
            || $student->subscriptions()->exists() || $student->reviews()->exists()) {
            return response()->json(['success' => false, 'message' => 'Student has learning or payment history. Suspend the account instead.'], 409);
        }
        $student->delete();

        return response()->noContent();
    }

    private function filters(Request $request): array
    {
        return $request->validate([
            'search' => 'nullable|string|max:200',
            'status' => 'nullable|in:active,suspended',
            'level_id' => 'nullable|integer|exists:levels,id',
            'placement_test_taken' => 'nullable|boolean',
            'date_from' => 'nullable|date',
            'date_to' => 'nullable|date|after_or_equal:date_from',
            'sort_by' => 'nullable|in:id,name,email,created_at',
            'sort_dir' => 'nullable|in:asc,desc',
            'page' => 'nullable|integer|min:1',
            'per_page' => 'nullable|integer|min:1|max:100',
        ]);
    }
}
