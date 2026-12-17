<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CategoryController extends Controller
{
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
