<?php

namespace App\Http\Controllers\Api\Public;

use App\Http\Controllers\Controller;
use App\Models\Admin;
use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class CategoryController extends Controller
{
    public function index(Request $request)
    {
        $data = $request->validate(['search' => 'nullable|string|max:200', 'status' => 'nullable|in:active,inactive', 'sort_by' => 'nullable|in:id,name,created_at', 'sort_dir' => 'nullable|in:asc,desc', 'page' => 'nullable|integer|min:1', 'per_page' => 'nullable|integer|min:1|max:100']);
        $query = Category::query()->withCount('courses');
        $isAdmin = Auth::guard('sanctum')->user() instanceof Admin;
        if (! $isAdmin) {
            $query->where('status', 'active');
        }
        if (! empty($data['search'])) {
            $query->where('name', 'like', '%'.$data['search'].'%');
        }
        if ($isAdmin && isset($data['status'])) {
            $query->where('status', $data['status']);
        }
        $query->orderBy($data['sort_by'] ?? 'name', $data['sort_dir'] ?? 'asc')->orderBy('id');

        return response()->json(['success' => true, 'data' => $query->paginate($data['per_page'] ?? 10)->withQueryString()]);
    }

    public function show(Category $category)
    {
        if ($category->status !== 'active' && ! (Auth::guard('sanctum')->user() instanceof Admin)) {
            abort(404);
        }

        return response()->json(['success' => true, 'data' => $category]);
    }
}
