<?php

namespace App\Http\Controllers\Api\Instructor;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

// Read and acknowledge notifications for the current instructor.
class NotificationController extends Controller
{
    public function index(Request $request)
    {
        return ['success' => true, 'data' => $request->user()->notifications()->paginate(20)];
    }

    public function unread(Request $request)
    {
        return ['success' => true, 'data' => ['count' => $request->user()->unreadNotifications()->count()]];
    }

    public function read(Request $request, string $notification)
    {
        // Resolve the UUID through this account's polymorphic relationship.
        $item = $request->user()->notifications()->findOrFail($notification);
        $item->markAsRead();

        return ['success' => true, 'data' => $item];
    }

    public function readAll(Request $request)
    {
        $request->user()->unreadNotifications()->update(['read_at' => now()]);

        return response()->noContent();
    }
}
