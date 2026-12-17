# ABJAD REST API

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

Login with `POST /api/login` and `{ "email": "student@example.com", "password": "password123", "role": "student" }`. Roles are `student`, `instructor`, and `admin`. The three roles have separate database tables and session guards; one browser session has one active role. Administrators are provisioned outside this public API. Instructor registration creates a pending account; an admin must approve it before course management.

Successful single-record operations return `{ "success": true, "data": { ... } }`. Collections return `{ "success": true, "data": { "current_page": 1, "data": [], "per_page": 10, "total": 0, "last_page": 1, "from": null, "to": null, ... } }`. The `data` object is Laravel's paginator and also contains pagination links. Deletion returns HTTP 204. Validation errors return 422 with Laravel's `message` and `errors`; authentication returns 401, authorization 403, missing records 404, and state conflicts 409. Missing or invalid CSRF tokens return 419. Rate limits return 429. Tutor unavailability returns 503.

Every paginated endpoint accepts `page` (1 or greater), `per_page` (1–100, default 10), `sort_by`, and `sort_dir` (`asc` or `desc`). Queries run on the server before pagination; query parameters are preserved in pagination links. Arabic and English `search` use the database's configured collation.

## Authentication and profiles

| Method | URL | Role | Body / purpose |
| --- | --- | --- | --- |
| POST | `/api/register/student` | Public | `name`, `email`, `password`, `password_confirmation`; optional `phone`, `nationality`, `native_language`. Requires an existing lowest `sort_order` level. Rate limited to 5/minute. |
| POST | `/api/register/instructor` | Public | `name`, `email`, `password`, `password_confirmation`, `phone`, `specialization`, `experience_years`, `qualification`, `cv` (string path), `certificates` (array of string paths); optional `bio`. Rate limited to 5/minute. |
| POST | `/api/login` | Public | `email`, `password`, `role`. Rate limited to 10/minute. |
| GET | `/api/{role}/me` | Same role | Return own profile. |
| PATCH | `/api/{role}/me` | Same role | Update safe profile fields. Student: `name`, `image`, `phone`, `nationality`, `native_language`; instructor: `name`, `image`, `phone`, `bio`, `specialization`, `qualification`, `experience_years`; admin: `name`, `image`. |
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
| GET | `/api/courses/{course}/lessons/{lesson}` | Active enrolled student or active approved owner | Full lesson including video URL. |
| GET | `/api/courses/{course}/reviews` | Public | `search` comment; sort `id,course_rating,instructor_rating,created_at`; includes average ratings. |
| GET | `/api/courses/{course}/reviews/{review}` | Public | Single review. |

Example combined query: `/api/courses?search=arabic&level_id=1&category_id=2&sort_by=created_at&sort_dir=desc&page=1&per_page=10`.

## Student

| Method | URL | Body / purpose |
| --- | --- | --- |
| GET | `/api/student/dashboard` | Own enrollment count, completed count, `overall_learning_progress` percentage based on completed lessons, recent courses with completed lesson counts, quiz results, placement result, level, and courses matching current level. |
| GET | `/api/student/enrollments` | `search` course title; `status=active|completed`, `course_id`; sort `id,enrolled_at,completed_at`. |
| GET | `/api/student/enrollments/{enrollment}` | Own enrollment and lesson progress. |
| GET | `/api/student/subscriptions` | Own subscriptions; `status`; sort `id,starts_at,ends_at,created_at`. |
| GET | `/api/student/payments` | Own subscription payment history; `status`, `payment_method`, `date_from`, `date_to`; sort `id,amount,paid_at,created_at`. |
| POST | `/api/student/courses/{course}/enroll` | Enroll once in a published course; no request body. |
| POST | `/api/student/enrollments/{enrollment}/lessons/{lesson}/complete` | Mark one lesson complete. Completing all lessons marks enrollment complete. |
| POST | `/api/student/courses/{course}/reviews` | `course_rating` and `instructor_rating` (1–5), optional `comment`; enrollment required, one review per course. |
| PATCH | `/api/student/reviews/{review}` | Update own review with the same fields. |
| DELETE | `/api/student/reviews/{review}` | Delete own review. |
| GET | `/api/student/courses/{course}/quizzes` | Enrolled course's published quizzes; `search` title; sort `id,title,created_at`. |
| GET | `/api/student/courses/{course}/quizzes/{quiz}` | Questions without correct answers, explanations, or grading fields. |
| POST | `/api/student/courses/{course}/quizzes/{quiz}/submit` | `{ "answers": [{ "question_id": 1, "value": "A" }] }`; all questions once; score calculated on server. |
| GET | `/api/student/courses/{course}/quizzes/{quiz}/attempts` | Own attempts; pagination. |
| GET | `/api/student/placement` | Published placement quiz, exactly 15 questions, without answers, explanations, or grading fields. |
| POST | `/api/student/placement/submit` | Same `answers` structure, exactly 15 valid answers. One submission per student. Returns the weighted attempt score, `correct_answers_count`, assigned `level`, recommended courses, and `classification_pending: false`. |
| GET | `/api/student/placement/result` | Own attempt, assigned level, and recommended published courses. `classification_pending` is false. |
| POST | `/api/student/tutor/converse` | `{ "message": "ما معنى كتاب؟", "history": [{ "role": "user", "text": "..." }] }`; reply is `{ "success": true, "data": { "reply": "..." } }`. History is sent by client and is not stored. Rate limited to 20/minute. |

For automatic grading, only `mcq` and `true_false` questions are supported. Their `correct_answer` JSON must be `{ "value": "A" }` or another string matching the submitted `value`. The server returns a percentage score. It does not return correct answers to students.

Placement classification counts correct answers separately from the weighted percentage: 0–5 gives Beginner, 6–10 Intermediate, and 11–15 Advanced. The `levels` table must contain records named `Beginner`, `Intermediate`, and `Advanced`; submission returns 409 if the needed level is absent. The assigned level and placement attempt are saved together.

## Instructor (approved account)

| Method | URL | Body / purpose |
| --- | --- | --- |
| GET | `/api/instructor/dashboard` | Own course counts, distinct students, completed enrollments, `student_progress` lesson counts and percentage, quiz count and average score, average course and instructor ratings, recent enrollments. |
| GET | `/api/instructor/courses` | Own courses; public course search/filter/sort parameters plus `status=draft|published|archived`. |
| POST | `/api/instructor/courses` | `title`, `description`, `thumbnail`, `category_id`, `level_id`; optional `preview_video`. New course is draft. |
| GET | `/api/instructor/courses/{course}` | Course details. |
| PATCH | `/api/instructor/courses/{course}` | Update editable course fields. |
| PATCH | `/api/instructor/courses/{course}/status` | `{ "status": "published" }`, `draft`, or `archived`. |
| DELETE | `/api/instructor/courses/{course}` | Delete own course only if it has no enrollments. |
| POST | `/api/instructor/courses/{course}/lessons` | `title`, `video_url`, `duration_seconds`, `sort_order`; optional `description`. |
| PATCH | `/api/instructor/courses/{course}/lessons/{lesson}` | Update own lesson. |
| DELETE | `/api/instructor/courses/{course}/lessons/{lesson}` | Delete own lesson only if it has no progress or quizzes. |
| GET | `/api/instructor/courses/{course}/quizzes` | Own course quizzes; `search`, `status`; sort `id,title,created_at`. |
| POST | `/api/instructor/courses/{course}/quizzes` | `title`; optional `passing_score` (0–100), `max_attempts`, `time_limit_minutes`. |
| GET | `/api/instructor/courses/{course}/quizzes/{quiz}` | Own quiz and questions, including answer keys. |
| PATCH | `/api/instructor/courses/{course}/quizzes/{quiz}` | Same fields plus `status=draft|published`; questions required before publication. Cannot edit after attempts. |
| DELETE | `/api/instructor/courses/{course}/quizzes/{quiz}` | Delete unused quiz and questions. |
| POST | `/api/instructor/courses/{course}/quizzes/{quiz}/questions` | `question_text`, `question_type=mcq|true_false`, `correct_answer={"value":"A"}`, `sort_order`; optional `options` string array, `points`, `image_url`, `audio_url`, `explanation`. MCQ needs at least two distinct options and a matching answer. True/false answer must be `true` or `false`. Draft only. |
| PATCH | `/api/instructor/courses/{course}/quizzes/{quiz}/questions/{question}` | Update draft question with same fields. |
| DELETE | `/api/instructor/courses/{course}/quizzes/{quiz}/questions/{question}` | Delete draft question. |
| GET | `/api/instructor/courses/{course}/quizzes/{quiz}/attempts` | Attempts for own course quiz; pagination. |

All instructor mutations check course ownership in the backend. An approved instructor can see their own draft course metadata. Other users cannot see draft courses.

## Admin

| Method | URL | Body / search / filters / sorting |
| --- | --- | --- |
| GET | `/api/admin/dashboard` | Real counts, paid payment sum, total and completed enrollments, recent students and instructors, top courses, enrollment chart data. |
| GET | `/api/admin/payments` | All subscription payments; `status`, `payment_method`, `date_from`, `date_to`; sort `id,amount,paid_at,created_at`. |
| GET | `/api/admin/plans` | All plans, including inactive; public plan search/sort parameters. |
| POST | `/api/admin/plans` | `name`, `billing_cycle`, `price`; optional `description`, `currency`, `is_active`. |
| PATCH | `/api/admin/plans/{plan}` | Update plan fields. |
| DELETE | `/api/admin/plans/{plan}` | Only when unused. |
| GET | `/api/admin/students` | `search` name/email; `status`, `level_id`; sort `id,name,email,created_at`. |
| GET | `/api/admin/students/{student}` | Student details. |
| PATCH | `/api/admin/students/{student}` | `{ "status": "active" }` or `suspended`. |
| GET | `/api/admin/instructors` | `search` name/email; `status`, `approval_status`; sort `id,name,email,created_at`. |
| GET | `/api/admin/instructors/{instructor}` | Instructor details. |
| PATCH | `/api/admin/instructors/{instructor}` | `{ "status": "active" }` or `suspended`. |
| POST | `/api/admin/instructors/{instructor}/review` | `{ "approval_status": "approved" }` or `rejected` with `rejection_reason`. Pending only. |
| POST | `/api/admin/categories` | `name`, `image`; optional `description`, `status`. |
| PATCH | `/api/admin/categories/{category}` | Update fields. |
| DELETE | `/api/admin/categories/{category}` | Only when unused. |
| POST | `/api/admin/levels` | `name`, `sort_order`. |
| PATCH | `/api/admin/levels/{level}` | Update fields. |
| DELETE | `/api/admin/levels/{level}` | Only when unused. |

## Current schema and integration limits

- Courses have no price, premium flag, or direct subscription relation. The enrollment endpoint currently treats every published course as free. Payment initiation, verification, purchase history for courses, and premium content rules need a product decision and likely schema changes. Existing payments belong to subscriptions only; their history can be read by each student and admins. Admin revenue is the sum of paid subscription payments; mixed currencies are not converted.
- A published 15-question placement quiz and the three named level records must be prepared separately. The backend does not create these academic content records automatically.
- There are no course sections, reading material entities, or learning history beyond lesson progress and timestamps.
- Gemini text conversation uses `GEMINI_API_KEY` and `GEMINI_MODEL` on the backend. No model is assumed. No server audio transport or conversation storage exists; microphone speech transcription and avatar behavior are frontend concerns pending a separate contract.
- `QuizAttempt` has a `time_limit_minutes` setting but no reliable server-started attempt flow yet, so this release does not enforce time limits. Only two question types have a defined grading contract.
