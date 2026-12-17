<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Instructor;
use App\Models\User;
use Illuminate\Http\Request;

class AdminAccountController extends Controller
{
    public function students(Request $request)
    {
        $data = $this->filters($request);
        $query = User::query()->with('level:id,name');
        if (! empty($data['search'])) {
            $query->where(fn ($q) => $q->where('name', 'like', '%'.$data['search'].'%')->orWhere('email', 'like', '%'.$data['search'].'%'));
        }
        if (isset($data['status'])) {
            $query->where('status', $data['status']);
        }
        if (isset($data['level_id'])) {
            $query->where('level_id', $data['level_id']);
        }
        $query->orderBy($data['sort_by'] ?? 'created_at', $data['sort_dir'] ?? 'desc')->orderBy('id');

        return response()->json(['success' => true, 'data' => $query->paginate($data['per_page'] ?? 10)->withQueryString()]);
    }

    public function instructors(Request $request)
    {
        $data = $this->filters($request);
        $query = Instructor::query();
        if (! empty($data['search'])) {
            $query->where(fn ($q) => $q->where('name', 'like', '%'.$data['search'].'%')->orWhere('email', 'like', '%'.$data['search'].'%'));
        }
        if (isset($data['status'])) {
            $query->where('status', $data['status']);
        }
        if (isset($data['approval_status'])) {
            $query->where('approval_status', $data['approval_status']);
        }
        $query->orderBy($data['sort_by'] ?? 'created_at', $data['sort_dir'] ?? 'desc')->orderBy('id');

        return response()->json(['success' => true, 'data' => $query->paginate($data['per_page'] ?? 10)->withQueryString()]);
    }

    public function student(User $student)
    {
        return response()->json(['success' => true, 'data' => $student->load('level:id,name')]);
    }

    public function instructor(Instructor $instructor)
    {
        return response()->json(['success' => true, 'data' => $instructor->makeVisible(['cv', 'certificates'])]);
    }

    public function updateStudent(Request $request, User $student)
    {
        $data = $request->validate(['status' => 'required|in:active,suspended']);
        $student->status = $data['status'];
        $student->save();

        return response()->json(['success' => true, 'data' => $student]);
    }

    public function updateInstructor(Request $request, Instructor $instructor)
    {
        $data = $request->validate(['status' => 'required|in:active,suspended']);
        $instructor->status = $data['status'];
        $instructor->save();

        return response()->json(['success' => true, 'data' => $instructor]);
    }

    public function reviewInstructor(Request $request, Instructor $instructor)
    {
        $data = $request->validate(['approval_status' => 'required|in:approved,rejected', 'rejection_reason' => 'required_if:approval_status,rejected|nullable|string|max:2000']);
        if ($instructor->approval_status !== 'pending') {
            return response()->json(['success' => false, 'message' => 'Request already reviewed.'], 409);
        }
        $instructor->approval_status = $data['approval_status'];
        $instructor->rejection_reason = $data['approval_status'] === 'rejected' ? $data['rejection_reason'] : null;
        $instructor->reviewed_at = now();
        $instructor->save();

        return response()->json(['success' => true, 'data' => $instructor]);
    }

    private function filters(Request $request): array
    {
        return $request->validate(['search' => 'nullable|string|max:200', 'status' => 'nullable|in:active,suspended', 'approval_status' => 'nullable|in:pending,approved,rejected', 'level_id' => 'nullable|integer|exists:levels,id', 'sort_by' => 'nullable|in:id,name,email,created_at', 'sort_dir' => 'nullable|in:asc,desc', 'page' => 'nullable|integer|min:1', 'per_page' => 'nullable|integer|min:1|max:100']);
    }
}
