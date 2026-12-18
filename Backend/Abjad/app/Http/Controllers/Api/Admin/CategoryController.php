<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CategoryController extends Controller
{
    // Get all categories with search, filters and pagination
    public function index(Request $request)
    {
        $data = $request->validate([
            'search' => 'nullable|string|max:200',
            'status' => 'nullable|in:active,inactive',
            'sort_by' => 'nullable|in:id,name,created_at',
            'sort_dir' => 'nullable|in:asc,desc',
            'page' => 'nullable|integer|min:1',
            'per_page' => 'nullable|integer|min:1|max:100',
        ]);

        $query = Category::query()->withCount('courses');

        // Search by category name
        if (!empty($data['search'])) {
            $query->where(
                'name',
                'like',
                '%' . $data['search'] . '%'
            );
        }

        // Filter categories by status
        if (!empty($data['status'])) {
            $query->where('status', $data['status']);
        }

        $query->orderBy(
            $data['sort_by'] ?? 'name',
            $data['sort_dir'] ?? 'asc'
        )->orderBy('id');

        return response()->json([
            'success' => true,
            'data' => $query
                ->paginate($data['per_page'] ?? 10)
                ->withQueryString(),
        ]);
    }

    // Get a single category
    public function show(Category $category)
    {
        return response()->json([
            'success' => true,
            'data' => $category->loadCount('courses'),
        ]);
    }

    // Create a new category
    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:100|unique:categories,name',
            'description' => 'nullable|string',
            'image' => 'required|string|max:255',
            'status' => 'nullable|in:active,inactive',
        ]);

        $category = new Category($data);

        $category->status = $data['status'] ?? 'active';

        $category->save();

        return response()->json([
            'success' => true,
            'data' => $category,
        ], 201);
    }

    // Update category information or status
    public function update(Request $request, Category $category)
    {
        $data = $request->validate([
            'name' => [
                'sometimes',
                'required',
                'string',
                'max:100',
                Rule::unique('categories')->ignore($category->id),
            ],

            'description' => 'nullable|string',
            'image' => 'sometimes|required|string|max:255',
            'status' => 'nullable|in:active,inactive',
        ]);

        $category->fill($data);

        // Update activation status
        if (isset($data['status'])) {
            $category->status = $data['status'];
        }

        $category->save();

        return response()->json([
            'success' => true,
            'data' => $category,
        ]);
    }

    // Delete a category if it is not used by any course
    public function destroy(Category $category)
    {
        if ($category->courses()->withTrashed()->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'Category has courses.',
            ], 409);
        }

        $category->delete();

        return response()->noContent();
    }
}
