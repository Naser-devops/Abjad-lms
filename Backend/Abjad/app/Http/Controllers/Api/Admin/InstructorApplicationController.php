<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Instructor;
use Illuminate\Http\Request;

class InstructorApplicationController extends Controller
{
    public function index(Request $request)
    {
        $data = $request->validate([
            'search' => 'nullable|string|max:200',
            'approval_status' => 'nullable|in:pending,approved,rejected',
            'date_from' => 'nullable|date',
            'date_to' => 'nullable|date|after_or_equal:date_from',
            'sort_by' => 'nullable|in:id,name,email,created_at',
            'sort_dir' => 'nullable|in:asc,desc',
            'page' => 'nullable|integer|min:1',
            'per_page' => 'nullable|integer|min:1|max:100',
        ]);
        $query = Instructor::query();
        if (! empty($data['search'])) {
            $query->where(fn ($q) => $q->where('name', 'like', '%'.$data['search'].'%')->orWhere('email', 'like', '%'.$data['search'].'%'));
        }
        if (isset($data['approval_status'])) {
            $query->where('approval_status', $data['approval_status']);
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

    public function show(Instructor $instructor)
    {
        return response()->json(['success' => true, 'data' => $instructor->makeVisible(['cv', 'certificates'])]);
    }

    public function approve(Instructor $instructor)
    {
        return $this->decide($instructor, 'approved');
    }

    public function reject(Request $request, Instructor $instructor)
    {
        $data = $request->validate(['rejection_reason' => 'required|string|max:2000']);

        return $this->decide($instructor, 'rejected', $data['rejection_reason']);
    }

    public function reviewInstructor(Request $request, Instructor $instructor)
    {
        $data = $request->validate(['approval_status' => 'required|in:approved,rejected', 'rejection_reason' => 'required_if:approval_status,rejected|nullable|string|max:2000']);

        return $this->decide($instructor, $data['approval_status'], $data['rejection_reason'] ?? null);
    }

    private function decide(Instructor $instructor, string $status, ?string $reason = null)
    {
        if ($instructor->approval_status !== 'pending') {
            return response()->json(['success' => false, 'message' => 'Request already reviewed.'], 409);
        }
        $instructor->approval_status = $status;
        $instructor->rejection_reason = $status === 'rejected' ? $reason : null;
        $instructor->reviewed_at = now();
        $instructor->save();

        return response()->json(['success' => true, 'data' => $instructor]);
    }
}
