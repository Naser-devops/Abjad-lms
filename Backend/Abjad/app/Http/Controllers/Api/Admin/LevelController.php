<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Level;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class LevelController extends Controller
{
    public function store(Request $request)
    {
        $level = Level::create($request->validate(['name' => 'required|string|max:100|unique:levels,name', 'sort_order' => 'required|integer|min:0|unique:levels,sort_order']));

        return response()->json(['success' => true, 'data' => $level], 201);
    }

    public function update(Request $request, Level $level)
    {
        $data = $request->validate(['name' => ['sometimes', 'required', 'string', 'max:100', Rule::unique('levels')->ignore($level->id)], 'sort_order' => ['sometimes', 'required', 'integer', 'min:0', Rule::unique('levels')->ignore($level->id)]]);
        if (in_array($level->name, ['Beginner', 'Intermediate', 'Advanced'], true) && isset($data['name']) && $data['name'] !== $level->name) {
            return response()->json(['success' => false, 'message' => 'Placement levels cannot be renamed.'], 409);
        }
        $level->update($data);

        return response()->json(['success' => true, 'data' => $level]);
    }

    public function destroy(Level $level)
    {
        if (in_array($level->name, ['Beginner', 'Intermediate', 'Advanced'], true)) {
            return response()->json(['success' => false, 'message' => 'Placement levels cannot be deleted.'], 409);
        }
        if ($level->users()->withTrashed()->exists()
            || $level->courses()->withTrashed()->exists()
            || $level->quizzes()->exists()) {
            return response()->json(['success' => false, 'message' => 'Level is in use.'], 409);
        }
        $level->delete();

        return response()->noContent();
    }
}
