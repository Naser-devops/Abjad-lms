<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Level;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class LevelController extends Controller
{
    public function index(Request $request)
    {
        $data = $request->validate(['search' => 'nullable|string|max:200', 'sort_by' => 'nullable|in:id,name,sort_order', 'sort_dir' => 'nullable|in:asc,desc', 'page' => 'nullable|integer|min:1', 'per_page' => 'nullable|integer|min:1|max:100']);
        $query = Level::query();
        if (! empty($data['search'])) {
            $query->where('name', 'like', '%'.$data['search'].'%');
        }
        $query->orderBy($data['sort_by'] ?? 'sort_order', $data['sort_dir'] ?? 'asc')->orderBy('id');

        return response()->json(['success' => true, 'data' => $query->paginate($data['per_page'] ?? 10)->withQueryString()]);
    }

    public function show(Level $level)
    {
        return response()->json(['success' => true, 'data' => $level]);
    }

    public function store(Request $request)
    {
        $level = Level::create($request->validate(['name' => 'required|string|max:100|unique:levels,name', 'sort_order' => 'required|integer|min:0|unique:levels,sort_order']));

        return response()->json(['success' => true, 'data' => $level], 201);
    }

    public function update(Request $request, Level $level)
    {
        $level->update($request->validate(['name' => ['sometimes', 'required', 'string', 'max:100', Rule::unique('levels')->ignore($level->id)], 'sort_order' => ['sometimes', 'required', 'integer', 'min:0', Rule::unique('levels')->ignore($level->id)]]));

        return response()->json(['success' => true, 'data' => $level]);
    }

    public function destroy(Level $level)
    {
        if ($level->users()->exists() || $level->courses()->exists() || $level->quizzes()->exists()) {
            return response()->json(['success' => false, 'message' => 'Level is in use.'], 409);
        }
        $level->delete();

        return response()->noContent();
    }
}
