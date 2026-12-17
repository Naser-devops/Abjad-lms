<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Admin;
use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;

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

    public function store(Request $request)
    {
        $data = $request->validate(['name' => 'required|string|max:100|unique:categories,name', 'description' => 'nullable|string', 'image' => 'required|string|max:255', 'status' => 'nullable|in:active,inactive']);
        $category = new Category($data);
        $category->status = $data['status'] ?? 'active';
        $category->save();

        return response()->json(['success' => true, 'data' => $category], 201);
    }

    public function update(Request $request, Category $category)
    {
        $data = $request->validate(['name' => ['sometimes', 'required', 'string', 'max:100', Rule::unique('categories')->ignore($category->id)], 'description' => 'nullable|string', 'image' => 'sometimes|required|string|max:255', 'status' => 'nullable|in:active,inactive']);
        $category->fill($data);
        if (isset($data['status'])) {
            $category->status = $data['status'];
        }
        $category->save();

        return response()->json(['success' => true, 'data' => $category]);
    }

    public function destroy(Category $category)
    {
        if ($category->courses()->exists()) {
            return response()->json(['success' => false, 'message' => 'Category has courses.'], 409);
        }
        $category->delete();

        return response()->noContent();
    }
}
