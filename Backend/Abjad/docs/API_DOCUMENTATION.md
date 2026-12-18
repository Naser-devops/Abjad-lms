# ABJAD REST API

Controllers are organized under `app/Http/Controllers/Api`: shared authentication in `AuthController.php`, and endpoint controllers in `Admin/`, `Instructor/`, `Student/`, and `Public/`. Existing student, instructor, and public URLs remain available.

## Setup and upgrade checks

- Run `php artisan migrate --seed` on a new database. The default seeder initializes the placement quiz and levels. Demo users are limited to local and test environments. For an existing database, run `php artisan db:seed --class=PlacementTestSeeder` after reviewing the existing quiz and checking the three files in `public/placement-audio`. The seeder stops on conflicting published content.
- For a pending instructor schema upgrade, take a backup and pause writes first. The migration copies all accounts including soft-deleted ones to applications, compares every professional field and stops on differences before removing legacy columns. Resolve discrepancies in a staging copy first. Already migrated databases need no repeat migration.
- Build the frontend with `VITE_API_URL` set to the backend origin if it is hosted separately. Without an override the production build uses the page origin, and the development server uses `http://localhost:8000`. Serve the API, Sanctum and media paths from the same origin or configure the origins and cookies below.

## Connection and responses

Routes live under `/api` and use **Laravel Sanctum SPA cookie authentication**. Protected routes use `auth:sanctum` plus role middleware. The browser must send its session cookie, and POST/PATCH/DELETE requests must send the CSRF token. Send `Accept: application/json` for JSON errors. There is no bearer token endpoint.

For the browser: request `GET /sanctum/csrf-cookie`, then send `POST /api/login`, and include cookies plus the `X-XSRF-TOKEN` header on later write requests. For Axios, set `withCredentials: true` and `withXSRFToken: true`. The frontend origin must appear in `SANCTUM_STATEFUL_DOMAINS` (host and port, no scheme) and `CORS_ALLOWED_ORIGINS` (full origin), and `SESSION_DOMAIN` must match when using subdomains. The example environment uses `http://localhost:5173`. Login outside a stateful session returns 419.

```js
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:8000',
  withCredentials: true,
  withXSRFToken: true,
  headers: { Accept: 'application/json' },
});

await api.get('/sanctum/csrf-cookie');
await api.post('/api/login', {
  email: 'student@example.com',
  password: 'password123',
  role: 'student',
});
const profile = await api.get('/api/student/me');
await api.post('/api/student/logout');
```

Login with `POST /api/login` and `{ "email": "student@example.com", "password": "password123", "role": "student" }`. Roles are `student`, `instructor`, and `admin`. The three roles have separate database tables and session guards; one browser session has one active role. Administrators are provisioned outside this public API. Instructor registration creates an account without an application. See [instructor access](INSTRUCTOR_API.md).

Successful single-record operations return `{ "success": true, "data": { ... } }`. Collections return `{ "success": true, "data": { "current_page": 1, "data": [], "per_page": 10, "total": 0, "last_page": 1, "from": null, "to": null, ... } }`. The `data` object is Laravel's paginator and also contains pagination links. Deletion returns HTTP 204. Validation errors return 422 with Laravel's `message` and `errors`; authentication returns 401, authorization 403, missing records 404, and state conflicts 409. Missing or invalid CSRF tokens return 419. Rate limits return 429. Tutor unavailability returns 503.

Every paginated endpoint accepts `page` (1 or greater), `per_page` (1–100, default 10), `sort_by`, and `sort_dir` (`asc` or `desc`). Queries run on the server before pagination; query parameters are preserved in pagination links. Arabic and English `search` use the database's configured collation.

## Authentication and profiles

| Method | URL | Role | Body / purpose |
| --- | --- | --- | --- |
| POST | `/api/register/student` | Public | `name`, `email`, `password`, `password_confirmation`; optional `phone`, `nationality`, `native_language`. Requires an existing lowest `sort_order` level. Rate limited to 5/minute. |
| POST | `/api/register/instructor` | Public | `name`, `email`, `password`, `password_confirmation`. Rate limited to 5/minute.
| POST | `/api/login` | Public | `email`, `password`, `role`. Rate limited to 10/minute. |
| GET | `/api/{role}/me` | Same role | Return own profile. |
| PATCH | `/api/{role}/me` | Same role | Update safe profile fields. Student: `name`, `image`, `phone`, `nationality`, `native_language`; instructor: `name`, `image`, `phone`, `bio`, `nationality`; admin: `name`, `image`. |
| POST | `/api/{role}/logout` | Same role | End session. |

`{role}` above is one of `student`, `instructor`, or `admin`. Passwords, Google IDs, instructor CVs, and certificates are hidden from normal model JSON.

## Public catalog

| Method | URL | Role | Search / filters / sorting |
| --- | --- | --- | --- |
| GET | `/api/categories` | Public | `search` name; admin may filter `status=active|inactive`; sort `id,name,created_at`. Public list only returns active categories. |
| GET | `/api/categories/{category}` | Public | Active category details; inactive categories return 404 except to admins. |
| GET | `/api/levels` | Public | `search` name; sort `id,name,sort_order`. |
| GET | `/api/levels/{level}` | Public | Level details. |
| GET | `/api/plans` | Public | Active subscription plans; `search` name; `billing_cycle`; sort `id,name,price,created_at`. |
| GET | `/api/plans/{plan}` | Public | Active plan details; inactive plans are visible only to admins. |
| GET | `/api/courses` | Public | `search` title/description/instructor; `category_id`, `level_id`, `instructor_id`; sort `id,title,created_at,published_at`. Only published courses. |
| GET | `/api/courses/{course}` | Public | Published course details, without lesson video URLs. |
| GET | `/api/courses/{course}/lessons` | Public | Lesson metadata only; `search` title; sort `id,title,sort_order,created_at`. |
| GET | `/api/instructors` | Public | Lists active instructors with approved applications and their published course counts. Supports `page` and `per_page` (1–24). |
| GET | `/api/instructors/{instructor}` | Public | Public profile and paginated published courses. Returns 404 for profiles outside the directory. |
| GET | `/api/courses/{course}/lessons/{lesson}` | Eligible subscribed student or authorized owner | Full lesson including video URL. |
| GET | `/api/courses/{course}/reviews` | Public | `search` comment; sort `id,course_rating,instructor_rating,created_at`; includes average ratings. |
| GET | `/api/courses/{course}/reviews/{review}` | Public | Single review. |

Example combined query: `/api/courses?search=arabic&level_id=1&category_id=2&sort_by=created_at&sort_dir=desc&page=1&per_page=10`.

## Student

| Method | URL | Body / purpose |
| --- | --- | --- |
| GET | `/api/student/dashboard` | Own enrollment count, completed count, `overall_learning_progress` percentage based on completed lessons, recent courses with completed lesson counts, quiz results, placement result, level, and courses matching current level. |
| GET | `/api/student/enrollments` | `search` course title; `status=active|completed`, `course_id`; sort `id,enrolled_at,completed_at`. |
| GET | `/api/student/enrollments/{enrollment}` | Own enrollment and lesson progress, including the current user’s `own_review` or null. The list endpoint includes `course.lessons_count`. |
| POST | `/api/student/subscriptions` | Send `plan_id` for an active plan. Creates one pending manual request without access, automatic renewal or any charge. Existing requests and overlapping access return 409. |
| POST | `/api/student/enrollments/{enrollment}/lessons/{lesson}/watch` | Send `seconds` (1–30) sampled during embedded playback. Returns 204. Samples estimate viewing time and do not complete lessons. |
| GET | `/api/student/subscriptions` | Own subscriptions; `status`; sort `id,starts_at,ends_at,created_at`. |
| GET | `/api/student/payments` | Own subscription payment history; `status`, `payment_method`, `date_from`, `date_to`; sort `id,amount,paid_at,created_at`. |
| POST | `/api/student/courses/{course}/enroll` | No body. Requires a current subscription and a published course at or below the student level. |
| POST | `/api/student/enrollments/{enrollment}/lessons/{lesson}/complete` | Mark one lesson complete. Completing all lessons marks enrollment complete. |
| POST | `/api/student/courses/{course}/reviews` | `course_rating` and `instructor_rating` (1–5), optional `comment`; enrollment required, one review per course. |
| PATCH | `/api/student/reviews/{review}` | Update own review with the same fields. |
| DELETE | `/api/student/reviews/{review}` | Delete own review. |
| GET | `/api/student/courses/{course}/quizzes` | Eligible enrolled student’s published course and lesson quizzes and exercises; `search` title; sort `id,title,created_at`. |
| GET | `/api/student/courses/{course}/quizzes/{quiz}` | Untimed questions exclude answers and grading fields. Timed quizzes show only metadata and `questions_count` until started. |
| POST | `/api/student/courses/{course}/quizzes/{quiz}/start` | Start or resume a timed quiz. Returns questions, `attempt_id` and `seconds_remaining`. The original start persists across reloads. |
| POST | `/api/student/courses/{course}/quizzes/{quiz}/submit` | `{ "answers": [{ "question_id": 1, "value": "A" }] }`; include `attempt_id` for timed quizzes. Submit every answer once before the deadline. The server calculates the score. |
| GET | `/api/student/courses/{course}/quizzes/{quiz}/attempts` | Own attempts; pagination. |
| GET | `/api/student/placement` | Published placement quiz, exactly 15 questions, without answers, explanations, or grading fields. |
| POST | `/api/student/placement/submit` | Same `answers` structure, exactly 15 valid answers. One submission per student. Returns the weighted attempt score, `correct_answers_count`, assigned `level`, recommended courses, and `classification_pending: false`. |
| GET | `/api/student/placement/result` | Own attempt, assigned level, and recommended published courses. `classification_pending` is false. |
| POST | `/api/student/tutor/converse` | `{ "message": "ما معنى كتاب؟", "history": [{ "role": "user", "text": "..." }] }`; reply is `{ "success": true, "data": { "reply": "..." } }`. History is sent by client and is not stored. Rate limited to 20/minute. |

For automatic grading, only `mcq` and `true_false` questions are supported. Their `correct_answer` JSON must be `{ "value": "A" }` or another string matching the submitted `value`. The server returns a percentage score. It does not return correct answers to students.

Placement classification counts correct answers separately from the weighted percentage: 0–5 gives Beginner, 6–10 Intermediate, and 11–15 Advanced. The `levels` table must contain records named `Beginner`, `Intermediate`, and `Advanced`; submission returns 409 if the needed level is absent. The assigned level and placement attempt are saved together.

## Instructor

[Frontend integration guide](INSTRUCTOR_FRONTEND_GUIDE.md)

[Full endpoint table, approval rules, file uploads, analytics, setup and Postman guide](INSTRUCTOR_API.md)

### Course management

| Method | URL | Body / purpose |
| --- | --- | --- |
| GET | `/api/instructor/dashboard` | Own course counts, distinct students, completed enrollments, `student_progress` lesson counts and percentage, quiz count and average score, average course and instructor ratings, recent enrollments. |
| GET | `/api/instructor/courses` | Own courses; public course search/filter/sort parameters plus `status=draft|published|archived`. |
| POST | `/api/instructor/courses` | `title`, `description`, `thumbnail` (image upload), `category_id`, `level_id`; optional `preview_video`. New course is draft. |
| GET | `/api/instructor/courses/{course}` | Course details. |
| PUT or PATCH | `/api/instructor/courses/{course}` | Partial metadata edit. Do not send status, published_at or instructor_id. |
| PATCH | `/api/instructor/courses/{course}/publish` | Publish or republish an owned course with at least one lesson. No body. |
| PATCH | `/api/instructor/courses/{course}/archive` | Hide from catalog and stop new enrollments. No body. |
| DELETE | `/api/instructor/courses/{course}` | Delete own course only if it has no enrollments. |
| POST | `/api/instructor/courses/{course}/lessons` | `title`, `video_url` (YouTube), `duration_seconds`. Optional `description` and next `sort_order`. |
| PATCH | `/api/instructor/courses/{course}/lessons/{lesson}` | Update own lesson. |
| DELETE | `/api/instructor/courses/{course}/lessons/{lesson}` | Delete own lesson only if it has no progress or quizzes. |
| GET | `/api/instructor/courses/{course}/quizzes` | Own course quizzes; `search`, `status`; sort `id,title,created_at`. |
| POST | `/api/instructor/courses/{course}/quizzes` | `title`; optional `passing_score` (0–100), `max_attempts`, `time_limit_minutes`. |
| GET | `/api/instructor/courses/{course}/quizzes/{quiz}` | Own quiz and questions, including answer keys. |
| PATCH | `/api/instructor/courses/{course}/quizzes/{quiz}` | Same fields plus `status=draft|published`; publication requires 10 course questions, 5 lesson questions or at least one exercise question. Cannot edit after attempts. |
| DELETE | `/api/instructor/courses/{course}/quizzes/{quiz}` | Delete unused quiz and questions. |
| POST | `/api/instructor/courses/{course}/quizzes/{quiz}/questions` | `question_text`, `question_type=mcq|true_false`, `correct_answer={"value":"A"}`, `sort_order`; optional `options` string array, `points`, `image_url`, `audio_url`, `explanation`. MCQ needs at least two distinct options and a matching answer. True/false answer must be `true` or `false`. Draft only. |
| PATCH | `/api/instructor/courses/{course}/quizzes/{quiz}/questions/{question}` | Update draft question with same fields. |
| DELETE | `/api/instructor/courses/{course}/quizzes/{quiz}/questions/{question}` | Delete draft question. |
| GET | `/api/instructor/courses/{course}/quizzes/{quiz}/attempts` | Attempts for own course quiz; pagination. |

All instructor mutations check course ownership in the backend. An approved instructor can see their own draft course metadata. Other users cannot see draft courses.

## Admin

Every `/api/admin/*` endpoint below requires `auth:sanctum` and the authenticated `Admin` role. The `Admin` table has no account-status column, so no additional admin status check can be applied. Students and instructors receive 403. Admins manage the platform; they do not edit lessons, quizzes, questions, or grades.

| Method | URL | Body / search / filters / sorting |
| --- | --- | --- |
| GET | `/api/admin/dashboard` | Counts for students, instructors, approvals, courses, and enrollments; six-month registration/enrollment charts (including zero months); status and level distributions; five most recent students, instructors, pending applications, and top enrolled courses. Existing `confirmed_revenue` is the sum of stored paid payments, not verified gateway revenue. |
| GET | `/api/admin/payments` | All subscription payments; `status`, `payment_method`, `date_from`, `date_to`; sort `id,amount,paid_at,created_at`. |
| GET | `/api/admin/subscription-requests` | Paginated manual requests, oldest first. Review under Admin → Plans. |
| PATCH | `/api/admin/subscription-requests/{subscription}` | Send `decision` as `activate` or `decline`. Verify eligibility and any external payment separately. Activation grants one billing period and does not create a payment. |
| GET | `/api/admin/plans` | All plans, including inactive; public plan search/sort parameters. |
| POST | `/api/admin/plans` | `name`, `billing_cycle`, `price`; optional `description`, `currency`, `is_active`. |
| PATCH | `/api/admin/plans/{plan}` | Update plan fields. |
| DELETE | `/api/admin/plans/{plan}` | Only when unused. |
| GET | `/api/admin/users` | Unified students and instructors. `search` name/email; `role=student|instructor`, `status`, `date_from`, `date_to`; sort `id,name,email,role,status,created_at`. Each row has `role` and `id` because numeric IDs may overlap. |
| GET | `/api/admin/students` | `search` name/email; `status`, `level_id`, `placement_test_taken`, `date_from`, `date_to`; sort `id,name,email,created_at`. Includes enrollment and completed-course counts. |
| POST | `/api/admin/students` | `name`, `email`, `password`, `password_confirmation`, `level_id`; optional `status`, `phone`, `nationality`, `native_language`, `image`. |
| GET | `/api/admin/students/{student}` | Profile, level, enrollment and completed-course counts. |
| PATCH | `/api/admin/students/{student}` | Update allowed profile fields, email, password (with confirmation), level, or `status=active|suspended`. |
| DELETE | `/api/admin/students/{student}` | Soft-delete only when no enrollments, attempts, subscriptions, or reviews exist; otherwise 409. |
| GET | `/api/admin/instructors` | `search` name/email; `status`, `approval_status`, `date_from`, `date_to`; sort `id,name,email,created_at`. Includes course count, enrolled-student count, and average instructor rating. |
| POST | `/api/admin/instructors` | `name`, `email`, `password`, `password_confirmation`, `phone`, `specialization`, `qualification`, `cv`, `certificates`; optional profile fields and `status`. New applications remain pending. |
| GET | `/api/admin/instructors/{instructor}` | Profile, CV/certificates, approval status, course and enrolled-student counts, rating. |
| PATCH | `/api/admin/instructors/{instructor}` | Update allowed profile fields, password, or account status. Approval changes use the application endpoints. |
| DELETE | `/api/admin/instructors/{instructor}` | Soft-delete only when no courses, earnings, or withdrawals exist; otherwise 409. |
| GET | `/api/admin/instructor-applications` | `search` name/email, `approval_status`, `date_from`, `date_to`; sort `id,name,email,created_at`. |
| GET | `/api/admin/instructor-applications/{instructor}` | Application details including CV and certificates. |
| PATCH | `/api/admin/instructor-applications/{instructor}/approve` | Approve a pending application. |
| PATCH | `/api/admin/instructor-applications/{instructor}/reject` | `{ "rejection_reason": "..." }`; reject a pending application. |
| POST | `/api/admin/instructors/{instructor}/review` | Existing compatible endpoint: `{ "approval_status": "approved" }` or `rejected` with `rejection_reason`. Pending only. |
| GET | `/api/admin/courses` | All course statuses. `search` title/instructor, `category_id`, `level_id`, `instructor_id`, `status`, `date_field=created_at|published_at`, `date_from`, `date_to`; sort `id,title,created_at,published_at`. |
| GET | `/api/admin/courses/{course}` | Instructor, category, level, enrollment counts, and ratings. |
| GET | `/api/admin/categories` | Same paginated list as public route, with inactive categories visible to admin. |
| GET | `/api/admin/categories/{category}` | Category details including inactive ones. |
| POST | `/api/admin/categories` | `name`, `image`; optional `description`, `status`. |
| PATCH | `/api/admin/categories/{category}` | Update fields. |
| DELETE | `/api/admin/categories/{category}` | Only when unused. |
| GET | `/api/admin/levels` | Same paginated level list as public route. |
| GET | `/api/admin/levels/{level}` | Level details. |
| POST | `/api/admin/levels` | `name`, `sort_order`. |
| PATCH | `/api/admin/levels/{level}` | Update fields; placement level names cannot be changed. |
| DELETE | `/api/admin/levels/{level}` | Only when unused and not named Beginner, Intermediate, or Advanced. |
| GET | `/api/admin/enrollments` | `search` student name/email/course, `course_id`, `student_id`, `instructor_id`, `status`, `date_from`, `date_to`; sort `id,enrolled_at,completed_at,created_at`. Includes student, course, instructor, and completed lesson count. |
| GET | `/api/admin/enrollments/{enrollment}` | Enrollment details and lesson progress. |
| PATCH | `/api/admin/enrollments/{enrollment}/status` | `{ "status": "active" }` or `completed`. A completed status requires every lesson to be marked complete; the endpoint never creates progress or changes grades. |
| GET | `/api/admin/reports/users` | Registrations and account status counts; six-month student/instructor trends. |
| GET | `/api/admin/reports/courses` | Counts by status/category/level and five most enrolled courses. |
| GET | `/api/admin/reports/enrollments` | Status counts, completion rate, six-month trend. |
| GET | `/api/admin/reports/levels` | Student counts per level and placement completion counts. |
| GET | `/api/admin/reports/{report}/export` | CSV aggregate export for `users`, `courses`, `enrollments`, or `levels`. CSV cells beginning with spreadsheet formula characters are escaped. |

Admin management lists use `page`, `per_page` (default 10, maximum 100), whitelisted `sort_by`, and `sort_dir`. Date ranges use `date_from` and `date_to` (`YYYY-MM-DD`, inclusive). Invalid ranges return 422. Report JSON and CSV export accept the same date range. Monthly report charts show six calendar months ending with `date_to`'s month or the current month.

Example account creation:

```json
{"name":"Student One","email":"student@example.com","password":"password123","password_confirmation":"password123","level_id":1}
```

Example unified user row: `{"id":1,"name":"Student One","email":"student@example.com","status":"active","created_at":"...","role":"student","approval_status":null}`. An instructor may also have `id: 1`; use `role` and `id` together. Example dashboard chart: `{"labels":["2026-07","2026-08","2026-09","2026-10","2026-11","2026-12"],"values":[0,0,1,0,2,3]}`. These values are illustrative; the API calculates real counts.

Only the owner can change a course. Start in draft. Use publish for draft → published and archived → published. Archive removes public visibility and new enrollment without deleting records. Admins can inspect all courses and suspend accounts, with no course write actions. Use the dedicated actions instead of the removed status URLs. An enrollment prevents deletion. A published course or one with enrollments must keep at least one lesson. Adding a lesson reopens completed enrollments without removing earlier lesson progress. Removing an unused lesson recomputes completion. Draft lessons and assessments are never student content.

Published course previews and syllabus metadata stay public. POST /api/student/courses/{course}/enroll requires an active student and an active or trialing subscription with starts_at ≤ now < ends_at. Trial bounds also apply when present. The course level sort_order must not exceed the student level. Published protected content enforces these conditions and enrollment. Archived content requires an existing enrollment and a current subscription. The level check is not reapplied to archives. My Courses uses GET /api/student/enrollments and includes course.status even after expiry. Renewal restores access without creating another enrollment.

The lesson list is /api/courses/{course}/lessons. A full lesson adds /{lesson}. All earlier lessons must be complete before opening or completing a later lesson or taking its assessment. POST /api/student/enrollments/{enrollment}/lessons/{lesson}/complete records progress. Student quizzes use /api/student/courses/{course}/quizzes, /{quiz}, /{quiz}/submit and /{quiz}/attempts. Both lesson and course targets are included. Only published MCQ and true/false content is automatically graded. Placement and level tests are separate. The current code has no automatic level-completion evaluator. Any future required-course query must exclude unavailable archives for students who cannot enroll.

## Current schema and integration limits

- Courses have no price, premium flag, or direct subscription relation. Enrollment and study require a current platform subscription. Payment initiation, verification, purchase history for courses, and premium content rules need a product decision and likely schema changes. Existing payments belong to subscriptions only; their history can be read by each student and admins. Admin revenue is the sum of paid subscription payments; mixed currencies are not converted.
- The default seeder provisions a 15-question placement quiz and the three named levels. Migrations alone do not seed data.
- There are no course sections, reading material entities, or learning history beyond lesson progress and timestamps.
- Gemini text conversation uses `GEMINI_API_KEY` and `GEMINI_MODEL` on the backend. No model is assumed. No server audio transport or conversation storage exists; microphone speech transcription and avatar behavior are frontend concerns pending a separate contract.
- Timed course, lesson and exercise quizzes consume an attempt at start. An expired attempt appears in history without a score. The server rejects late and duplicate submissions. Untimed quizzes and the separate placement flow retain their submission contracts.
- Instructor question generation requires the backend Gemini configuration. The instructor selects a draft exercise and sends lesson text for preview, then separately confirms before adding questions. No questions are published automatically.
- Watch totals include samples received from the embedded YouTube player. External playback and sessions where the API is blocked are not measured. These estimates are not evidence of course completion.
- No persistent platform settings model or table exists. No `/api/admin/settings` endpoint is registered, and `.env` and secrets cannot be changed through this API. The smallest future change would be a dedicated key/value settings table with an allowlist of non-secret keys, subject to team approval.
