<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class UserController extends Controller
{
    public function index(Request $request)
    {
        $data = $request->validate([
            'search' => 'nullable|string|max:200',
            'role' => 'nullable|in:student,instructor',
            'status' => 'nullable|in:active,suspended',
            'date_from' => 'nullable|date',
            'date_to' => 'nullable|date|after_or_equal:date_from',
            'sort_by' => 'nullable|in:id,name,email,role,status,created_at',
            'sort_dir' => 'nullable|in:asc,desc',
            'page' => 'nullable|integer|min:1',
            'per_page' => 'nullable|integer|min:1|max:100',
        ]);
        $students = DB::table('users')->whereNull('deleted_at')
            ->select('id', 'name', 'email', 'status', 'created_at')
            ->selectRaw("'student' as role, NULL as approval_status");
        $instructors = DB::table('instructors')->whereNull('deleted_at')
            ->select('id', 'name', 'email', 'status', 'created_at')
            ->selectRaw("'instructor' as role, (select approval_status from instructor_applications where instructor_id = instructors.id) as approval_status");
        $query = DB::query()->fromSub($students->unionAll($instructors), 'accounts');
        if (! empty($data['search'])) {
            $query->where(fn ($q) => $q->where('name', 'like', '%'.$data['search'].'%')->orWhere('email', 'like', '%'.$data['search'].'%'));
        }
        if (isset($data['role'])) {
            $query->where('role', $data['role']);
        }
        if (isset($data['status'])) {
            $query->where('status', $data['status']);
        }
        if (isset($data['date_from'])) {
            $query->whereDate('created_at', '>=', $data['date_from']);
        }
        if (isset($data['date_to'])) {
            $query->whereDate('created_at', '<=', $data['date_to']);
        }
        $query->orderBy($data['sort_by'] ?? 'created_at', $data['sort_dir'] ?? 'desc')->orderBy('role')->orderBy('id');

        return response()->json(['success' => true, 'data' => $query->paginate($data['per_page'] ?? 10)->withQueryString()]);
    }
}
