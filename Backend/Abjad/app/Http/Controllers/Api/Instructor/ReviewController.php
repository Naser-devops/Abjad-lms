<?php

namespace App\Http\Controllers\Api\Instructor;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

// Summarize read-only ratings for courses owned by the instructor.
class ReviewController extends Controller
{
    public function index(Request $request)
    {
        $data = $request->validate([
            'course_id' => 'integer',
            'search' => 'string|max:200',
            'course_rating' => 'integer|between:1,5',
            'instructor_rating' => 'integer|between:1,5',
            'per_page' => 'integer|between:1,100',
        ]);
        $query = $request->user()->reviews()->getQuery();
        foreach (['course_id', 'course_rating', 'instructor_rating'] as $field) {
            if (isset($data[$field])) {
                $query->where('reviews.'.$field, $data[$field]);
            }
        }
        if (isset($data['search'])) {
            $query->where('comment', 'like', '%'.$data['search'].'%');
        }
        // Use the same owner and search filters for ratings and the page of reviews.
        $stats = [];
        foreach (['course_rating', 'instructor_rating'] as $field) {
            $stats['average_'.$field] = (clone $query)->avg($field);
            $stats[$field.'_distribution'] = (clone $query)
                ->selectRaw($field.', count(*) as total')
                ->groupBy($field)->pluck('total', $field);
        }
        $stats['reviews'] = $query
            ->select('reviews.*')
            ->with(['user:id,name', 'course:id,title'])
            ->latest('reviews.created_at')
            ->paginate($data['per_page'] ?? 15);

        return ['success' => true, 'data' => $stats];
    }
}
