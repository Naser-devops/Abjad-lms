<?php

use App\Http\Middleware\EnsureAccountActive;
use App\Http\Middleware\EnsureInstructorApproved;
use App\Http\Middleware\EnsureRole;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        $middleware->statefulApi();
        $middleware->alias([
            'instructor.approved' => EnsureInstructorApproved::class,
            'account.active' => EnsureAccountActive::class,
            'role' => EnsureRole::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        $exceptions->render(function (Throwable $error, Request $request) {
            $instructorLogin = $request->is('api/login') && $request->input('role') === 'instructor';
            $courseRequest = $request->is('api/courses/*', 'api/student/courses/*', 'api/student/enrollments/*');
            if (! $courseRequest && ! $instructorLogin && ! $request->is('api/instructor/*', 'api/register/instructor')) {
                return null;
            }
            if ($error instanceof ValidationException) {
                return response()->json(['success' => false, 'message' => 'Validation failed', 'errors' => $error->errors()], 422);
            }
            $status = match (true) {
                $error instanceof AuthenticationException => 401,
                $error instanceof HttpExceptionInterface => $error->getStatusCode(),
                default => 500,
            };
            $message = match ($status) {
                401 => 'Authentication required.',
                403 => 'Access denied.',
                404 => 'Not found.',
                419 => 'Session expired. Refresh the CSRF cookie.',
                429 => 'Too many requests.',
                409, 422, 502, 503 => $error->getMessage() ?: 'Request failed.',
                default => 'Request failed.',
            };

            $headers = $error instanceof HttpExceptionInterface ? $error->getHeaders() : [];

            return response()->json(['success' => false, 'message' => $message], $status, $headers);
        });
    })->create();
