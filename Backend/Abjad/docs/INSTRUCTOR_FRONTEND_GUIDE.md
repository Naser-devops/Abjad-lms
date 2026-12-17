# Abjad instructor frontend guide

Use this guide with [the endpoint table](INSTRUCTOR_API.md) and the two [Postman files](postman). All URLs below include /api unless a different prefix is shown. Examples are illustrative JSON, sometimes abbreviated to show the fields a screen consumes. IDs, dates, filenames and counts are fictional. No sample is an actual account or credential.

## Start a session

1. Use the same hostname for the SPA and API, for example http://localhost:5173 and http://localhost:8000. Set Axios baseURL to the server origin, withCredentials and withXSRFToken to true, and Accept to application/json. Do not store bearer tokens. The browser sets Origin and Referer. Allow the exact frontend origin with credentials on the server.
2. GET /sanctum/csrf-cookie returns 204. Keep both cookies and send the URL-decoded XSRF-TOKEN cookie as X-XSRF-TOKEN on writes. Axios supports this automatically. Registration creates an account without starting a session. Login rotates the session. Always read the latest token.
3. After login call GET /api/instructor/me. Route by can_access_dashboard, not just approval_status. Refresh the profile and application after a decision. A local bypass requires APP_ENV=local and INSTRUCTOR_APPROVAL_REQUIRED=false. It does not change incomplete, pending, rejected or approved. A suspended account never passes.
4. For Google use a full browser navigation to the redirect URL. Google returns the code and state to Laravel in that same browser. Only a verified Google identity is accepted. Existing password accounts are not linked by email. On return to FRONTEND_URL fetch the profile. Never store an OAuth code, state or secret in Redux or Postman.
5. On 401 clear account state. On 419 refresh CSRF cookies and reauthenticate if needed before retrying a safe operation. Do not automatically replay submissions or withdrawals. Logout returns 204. Clear cached instructor data on role changes and logout.

### Postman walkthrough

Import both JSON files, select Abjad Local, enable the cookie jar and set password locally. Run Initialize Sanctum cookies → POST registerInstructor → POST login → Profile GET show → Dashboard GET instructor → POST logout. Expect 403 for an unapproved instructor unless local bypass is enabled. The Google items illustrate browser redirects only. Set IDs from actual responses and select files before sending multipart examples. Reorder requests require the complete real ID list. Do not bulk-run destructive examples.

## Screen map

| Screen | Calls in order |
| --- | --- |
| Login | CSRF cookie, Auth.login or Auth.googleRedirect, Profile.show |
| Register | CSRF cookie, Auth.registerInstructor, Auth.login |
| Instructor Application | Application.show, Application.store |
| Waiting for Approval | Profile.show and Application.show on refresh |
| Rejected Application | Application.show, downloadDocument, update, resubmit |
| Dashboard Overview | Dashboard.instructor and Notification.unread |
| My Courses | Course.index with optional status |
| Create Course | GET /api/categories and /api/levels, Course.store |
| Edit Course | Course.show, same selectors, Course.update |
| Course Details | Course.show, Lesson.index, Quiz.index, Report.index by course, Course.publish or archive |
| Manage Lessons | Lesson.index, show, store, update, reorder, destroy |
| Manage Quizzes | Quiz.index, show, store, update, attempts, attempt, destroy |
| Manage Questions | Quiz.show, Question.store, update, reorder, destroy |
| AI Generator | Course.index, Lesson.index, AI.preview, edit locally, AI.confirm, Quiz.show |
| Students | Student.index filtered by course or search |
| Student Details | Student.show and Quiz.attempts by student_id |
| Reports | Report.index, Report.export as a blob |
| Earnings | Earning.index filtered by currency |
| Withdrawals | Earning.index, Withdrawal.index, store, show, refresh earnings |
| Reviews | Review.index with optional course_id and rating |
| Notifications | Notification.index, unread, read, readAll |
| Profile | Profile.show and Profile.update |

## Course lifecycle and student access

Only the owner can change a course. Start in draft. Use publish for draft → published and archived → published. Archive removes public visibility and new enrollment without deleting records. Admins can inspect all courses and suspend accounts, with no course write actions. Use the dedicated actions instead of the removed status URLs. An enrollment prevents deletion. Draft lessons and assessments are never student content.

Published course previews and syllabus metadata stay public. POST /api/student/courses/{course}/enroll requires an active student and an active or trialing subscription with starts_at ≤ now < ends_at. Trial bounds also apply when present. The course level sort_order must not exceed the student level. Published protected content enforces these conditions and enrollment. Archived content requires an existing enrollment and a current subscription. The level check is not reapplied to archives. My Courses uses GET /api/student/enrollments and includes course.status even after expiry. Renewal restores access without creating another enrollment.

The lesson list is /api/courses/{course}/lessons. A full lesson adds /{lesson}. All earlier lessons must be complete before opening or completing a later lesson or taking its assessment. POST /api/student/enrollments/{enrollment}/lessons/{lesson}/complete records progress. Student quizzes use /api/student/courses/{course}/quizzes, /{quiz}, /{quiz}/submit and /{quiz}/attempts. Both lesson and course targets are included. Only published MCQ and true/false content is automatically graded. Placement and level tests are separate. The current code has no automatic level-completion evaluator. Any future required-course query must exclude unavailable archives for students who cannot enroll.

## Payload conventions

- Path values in braces are mandatory except index? on document downloads. Use positive numeric IDs, a notification UUID, or the document selector. All query fields are optional unless marked required. Page numbers start at 1. Configurable per_page is 1–100. Reapply filters manually on pagination. A paginator lives at data or a named child such as data.history. Its data array contains the rows. Preserve current_page, last_page, total, per_page and next_page_url.
- Send JSON unless uploading files. Use multipart/form-data with a browser-generated boundary. For multipart PATCH use POST plus _method=PATCH. File placeholders below are not literal strings. Send certificates[] repeatedly. CV is PDF only, certificates are PDF/JPG/PNG, 1–8 files, 5 MiB per document. Profile image limit is 3 MiB, thumbnails and question image_url 4 MiB. Images support JPG/JPEG/PNG/WebP. audio_url takes MP3/WAV/OGG up to 10 MiB. Private documents require authenticated blob downloads. Public upload values are relative paths. Prefix the API origin and /storage/ for display. Leave absolute legacy URLs unchanged.
- YouTube inputs accept watch?v=, youtu.be, embed and shorts. Use the returned video_id and embed_url, duration_seconds and sort_order. No local video upload. Course and lesson IDs must be nested under their actual owner.
- Quiz publication requires 10 course questions, 5 lesson questions or at least one exercise question. Attempts prevent edits. Only owners see answer keys. MCQ requires two or more distinct options and a matching string answer. True/false uses the strings "true" and "false". Draft-only types are fill_blank, pronunciation (reference text), ordering (permutation), matching (answer map), image and listening (required media). Time limits are stored but currently lack a server-side start timer.
- AI tasks are quiz, exercise, feedback, student-insights and course-insights. Questions return a preview. Other tasks return {"success":true,"data":{"text":"Review greetings"}}. Never send student identifiers in learning text. Confirm appends the validated edited list once to an existing draft. There is no automatic publishing or YouTube transcript extraction.
- Analytics use enrollment cohorts by enrolled_at, attempts by submitted_at, and cumulative watch time for selected enrollments. Dates use YYYY-MM-DD inclusive. Average scores or ratings without observations can be null. Completion is based on enrollment status. Student progress measures completed lesson assignments. Money is currency-specific, USD by default. Treat monetary decimals as display values and rely on the server for the available balance.
- API errors use success=false and message. A field error normally adds errors keyed by field or dotted array index, e.g. {"success":false,"message":"Validation failed","errors":{"email":["The email has already been taken."]}}. Business-rule 422 responses can contain a message alone. Example authorization error {"success":false,"message":"Access denied."}. 409 means a state conflict. 429 requires backoff. 500 is an unexpected error. 502/503 indicate provider or configuration problems. Do not parse 204, file responses or OAuth redirects as JSON.

## Endpoint reference

Replace {{...}} placeholders with your own local values. The middleware lists below are cumulative. Active means auth:sanctum + role:instructor + account.active. Approved adds instructor.approved. Owner adds EnsureCourseOwnership, which also verifies the nested targets. All routes use the API group. Google uses the web session stack. Every write through a stateful session requires a valid CSRF token.

## 1. Authentication

### Auth.registerInstructor

**POST** `/api/register/instructor`

`AuthController@registerInstructor` · Public, 5/min · HTTP 201

- Path parameters — None
- Query — None
- Required inputs — name (1–100), email (unique across all accounts including soft-deleted records), password (8+), password_confirmation
- Possible errors — 419, 422, 429, 500. 422 for invalid fields or constraints listed above.

Illustrative JSON request

```json
{
  "name": "Demo Instructor",
  "email": "{{email}}",
  "password": "{{password}}",
  "password_confirmation": "{{password}}"
}
```

Illustrative response

```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Demo Instructor",
    "email": "instructor@example.test",
    "image": null,
    "status": "active",
    "approval_status": "incomplete",
    "can_access_dashboard": false
  }
}
```

### Auth.login

**POST** `/api/login`

`AuthController@login` · Public SPA session, 10/min · HTTP 200

- Path parameters — None
- Query — None
- Required inputs — email, password, role=instructor
- Possible errors — 401, 403, 419, 422, 429, 500. 422 for invalid fields or constraints listed above.

Illustrative JSON request

```json
{
  "email": "{{email}}",
  "password": "{{password}}",
  "role": "instructor"
}
```

Illustrative response

```json
{
  "success": true,
  "data": {
    "role": "instructor",
    "account": {
      "id": 1,
      "email": "instructor@example.test",
      "status": "active"
    }
  }
}
```

### Auth.googleRedirect

**GET** `/api/instructor/google/redirect`

`AuthController@googleRedirect` · Public web session, 10/min · HTTP 302

- Path parameters — None
- Query — None
- Body — Browser navigation only
- Possible errors — 429, 500, 503. No body validation.

Illustrative response

302 Location redirect in the browser. No JSON.

### Auth.googleCallback

**GET** `/api/instructor/google/callback`

`AuthController@googleCallback` · Same browser and web session, 10/min · HTTP 302

- Path parameters — None
- Query — code and state (required, supplied by Google)
- Body — None
- Possible errors — 401, 403, 422, 429, 500, 503. 422 for invalid Google profile or conflicting email.

Illustrative response

302 Location redirect in the browser. No JSON.

### Auth.logout

**POST** `/api/instructor/logout`

`AuthController@logout` · auth:sanctum + role:instructor · HTTP 204

- Path parameters — None
- Query — None
- Body — None
- Possible errors — 401, 403, 419, 500. No body validation.

Illustrative response

204 No Content. No response body.

## 2. Application

### Application.show

**GET** `/api/instructor/application`

`ApplicationController@show` · Active · HTTP 200

- Path parameters — None
- Query — None
- Body — None
- Possible errors — 401, 403, 500. No body validation.

Illustrative response

```json
{
  "success": true,
  "data": {
    "approval_status": "incomplete"
  }
}
```

### Application.store

**POST** `/api/instructor/application`

`ApplicationController@store` · Active · HTTP 201

- Path parameters — None
- Query — None
- Required inputs — Multipart specialization, qualification (up to 255 each), experience_years (0–100), cv and certificates[]
- Possible errors — 401, 403, 409, 419, 422, 500. 422 for invalid fields or constraints listed above.

Illustrative multipart request

```text
specialization = Arabic
experience_years = 2
qualification = BA
cv = <select file>
certificates[] = <select file>
```

Illustrative response

```json
{
  "success": true,
  "data": {
    "id": 8,
    "instructor_id": 1,
    "specialization": "Arabic",
    "experience_years": 2,
    "qualification": "BA",
    "approval_status": "pending",
    "submitted_at": "2026-12-17T10:00:00Z",
    "reviewed_at": null,
    "rejection_reason": null,
    "has_cv": true,
    "certificate_count": 1
  }
}
```

### Application.update

**PATCH** `/api/instructor/application`

`ApplicationController@update` · Active · HTTP 200

- Path parameters — None
- Query — None
- Optional fields only — Any submission fields, only after rejection. Replacing certificates replaces the entire list.
- Possible errors — 401, 403, 404, 409, 419, 422, 500. 422 for invalid fields or constraints listed above.

Illustrative multipart request

```text
_method = PATCH
specialization = Arabic
experience_years = 2
qualification = BA
cv = <select file>
certificates[] = <select file>
```

Illustrative response

```json
{
  "success": true,
  "data": {
    "id": 8,
    "instructor_id": 1,
    "specialization": "Arabic",
    "experience_years": 2,
    "qualification": "BA",
    "approval_status": "rejected",
    "submitted_at": "2026-12-17T10:00:00Z",
    "reviewed_at": null,
    "rejection_reason": "Update CV",
    "has_cv": true,
    "certificate_count": 1
  }
}
```

### Application.resubmit

**POST** `/api/instructor/application/resubmit`

`ApplicationController@resubmit` · Active · HTTP 200

- Path parameters — None
- Query — None
- Body — No fields. Only a rejected application can be resubmitted. Review fields are forbidden.
- Possible errors — 401, 403, 404, 409, 419, 422, 500. 422 for invalid review fields.

Illustrative response

```json
{
  "success": true,
  "data": {
    "id": 8,
    "instructor_id": 1,
    "specialization": "Arabic",
    "experience_years": 2,
    "qualification": "BA",
    "approval_status": "pending",
    "submitted_at": "2026-12-17T10:00:00Z",
    "reviewed_at": null,
    "rejection_reason": null,
    "has_cv": true,
    "certificate_count": 1
  }
}
```

### Application.downloadDocument

**GET** `/api/instructor/application/documents/{document}/{index?}`

`ApplicationController@downloadDocument` · Active · HTTP 200

- Path parameters — document, index?
- Query — None
- Body — document=cv or certificates. Supply index only for certificates (zero-based).
- Possible errors — 401, 403, 404, 500. No body validation.

Illustrative response

200 Private attachment (binary).

## 3. Profile

### Profile.show

**GET** `/api/instructor/me`

`ProfileController@show` · Active · HTTP 200

- Path parameters — None
- Query — None
- Body — None
- Possible errors — 401, 403, 500. No body validation.

Illustrative response

```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Demo Instructor",
    "email": "instructor@example.test",
    "image": null,
    "status": "active",
    "approval_status": "incomplete",
    "can_access_dashboard": false
  }
}
```

### Profile.update

**PATCH** `/api/instructor/me`

`ProfileController@update` · Active · HTTP 200

- Path parameters — None
- Query — None
- Optional fields only — name (100), phone (30), nationality (100), bio (5000), image file
- Possible errors — 401, 403, 419, 422, 500. 422 for invalid fields or constraints listed above.

Illustrative multipart request

```text
_method = PATCH
name = Demo Instructor
image = <select file>
```

Illustrative response

```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Demo Instructor",
    "email": "instructor@example.test",
    "image": "instructor/1/image/example.jpg",
    "status": "active",
    "approval_status": "incomplete",
    "can_access_dashboard": false
  }
}
```

## 4. Dashboard

### Dashboard.instructor

**GET** `/api/instructor/dashboard`

`DashboardController@instructor` · Approved · HTTP 200

- Path parameters — None
- Query — currency (three uppercase letters, USD by default) e.g. `?currency=USD`
- Body — None
- Possible errors — 401, 403, 422, 500. 422 for invalid filters or pagination.

Illustrative response

```json
{
  "success": true,
  "data": {
    "course_performance": [
      {
        "id": 1,
        "title": "Arabic basics",
        "enrolled": 1,
        "completed": 0,
        "watch_seconds": 720,
        "completion_rate": 0
      }
    ],
    "most_enrolled_courses": [
      {
        "id": 1,
        "title": "Arabic basics",
        "enrolled": 1,
        "completed": 0,
        "watch_seconds": 720,
        "completion_rate": 0
      }
    ],
    "quiz_performance": [
      {
        "id": 1,
        "title": "Final",
        "type": "course",
        "attempts": 1,
        "average_score": 80
      }
    ],
    "pass_rate": 100,
    "failure_rate": 0,
    "course_completion_rate": 0,
    "total_watch_hours": 0.2,
    "most_watched_lessons": [
      {
        "lesson_id": 1,
        "title": "Greetings",
        "seconds": 720
      }
    ],
    "average_quiz_score": 80,
    "currency": "USD",
    "total_earnings": 125,
    "monthly_earnings": 125,
    "available_balance": "120.00",
    "pending_withdrawals": 5,
    "approved_withdrawals": 0,
    "reserved": 5,
    "total_withdrawn": 0,
    "watch_seconds": 720,
    "total_courses": 1,
    "published_courses": 1,
    "draft_courses": 0,
    "archived_courses": 0,
    "enrolled_students": 1,
    "completed_enrollments": 0,
    "total_lessons": 2,
    "total_quizzes": 1,
    "student_progress": {
      "completed_lessons": 1,
      "total_lesson_assignments": 2,
      "percentage": 50
    },
    "average_course_rating": 5,
    "average_instructor_rating": 4,
    "monthly_enrollments": [
      {
        "month": "2026-12",
        "total": 1
      }
    ],
    "earnings_chart": [
      {
        "period_month": "2026-12-01T00:00:00Z",
        "amount": "125.00"
      }
    ],
    "recent_courses": [
      {
        "id": 1,
        "instructor_id": 1,
        "title": "Arabic basics",
        "category_id": 1,
        "level_id": 1,
        "description": "Arabic for beginners",
        "thumbnail": "instructor/1/thumbnail/example.jpg",
        "status": "published"
      }
    ],
    "recent_reviews": [
      {
        "id": 1,
        "course_id": 1,
        "instructor_rating": 4,
        "course_rating": 5,
        "comment": "Clear explanations"
      }
    ],
    "recent_enrollments": [
      {
        "id": 1,
        "course_id": 1,
        "user_id": 2,
        "status": "active"
      }
    ],
    "top_courses": [
      {
        "id": 1,
        "title": "Arabic basics",
        "enrolled": 1,
        "completed": 0,
        "watch_seconds": 720,
        "completion_rate": 0
      }
    ],
    "students_needing_support": []
  }
}
```

## 5. Course Management

### Course.index

**GET** `/api/instructor/courses`

`CourseController@index` · Approved · HTTP 200

- Path parameters — None
- Query — search, category_id, level_id, status, sort_by=id/title/created_at/published_at, sort_dir=asc/desc, page, per_page e.g. `?search=Arabic&status=draft&sort_by=title&sort_dir=asc&per_page=10`
- Body — None
- Possible errors — 401, 403, 422, 500. 422 for invalid filters or pagination.

Illustrative response

```json
{
  "success": true,
  "data": {
    "current_page": 1,
    "data": [
      {
        "id": 1,
        "instructor_id": 1,
        "title": "Arabic basics",
        "category_id": 1,
        "level_id": 1,
        "description": "Arabic for beginners",
        "thumbnail": "instructor/1/thumbnail/example.jpg",
        "status": "draft",
        "lessons_count": 2,
        "enrollments_count": 1
      }
    ],
    "last_page": 1,
    "per_page": 15,
    "total": 1,
    "next_page_url": null,
    "prev_page_url": null
  }
}
```

### Course.store

**POST** `/api/instructor/courses`

`CourseController@store` · Approved · HTTP 201

- Path parameters — None
- Query — None
- Required inputs — Multipart title (max 255), description, thumbnail, category_id (active), level_id. Optional preview_video (HTTP/S, max 500). Never send status or instructor_id.
- Possible errors — 401, 403, 419, 422, 500. 422 for invalid fields or constraints listed above.

Illustrative multipart request

```text
title = Arabic basics
description = Arabic for beginners
level_id = {{level_id}}
category_id = {{category_id}}
thumbnail = <select file>
preview_video = https://youtu.be/abcdefghijk
```

Illustrative response

```json
{
  "success": true,
  "data": {
    "id": 1,
    "instructor_id": 1,
    "title": "Arabic basics",
    "category_id": 1,
    "level_id": 1,
    "description": "Arabic for beginners",
    "thumbnail": "instructor/1/thumbnail/example.jpg",
    "status": "draft"
  }
}
```

### Course.show

**GET** `/api/instructor/courses/{course}`

`CourseController@show` · Owner · HTTP 200

- Path parameters — course
- Query — None
- Body — None
- Possible errors — 401, 403, 404, 500. No body validation.

Illustrative response

```json
{
  "success": true,
  "data": {
    "id": 1,
    "instructor_id": 1,
    "title": "Arabic basics",
    "category_id": 1,
    "level_id": 1,
    "description": "Arabic for beginners",
    "thumbnail": "instructor/1/thumbnail/example.jpg",
    "status": "draft",
    "category": {
      "id": 1,
      "name": "Grammar"
    },
    "level": {
      "id": 1,
      "name": "Beginner"
    },
    "lessons_count": 2,
    "enrollments_count": 1
  }
}
```

### Course.update

**PUT / PATCH** `/api/instructor/courses/{course}`

`CourseController@update` · Owner · HTTP 200

- Path parameters — course
- Query — None
- Optional fields only — Any creation fields. PUT and PATCH both support partial updates. Never send instructor_id, status or published_at.
- Possible errors — 401, 403, 404, 419, 422, 500. 422 for invalid fields or constraints listed above.

Illustrative multipart request

```text
_method = PATCH
title = Arabic basics
description = Arabic for beginners
level_id = {{level_id}}
category_id = {{category_id}}
thumbnail = <select file>
preview_video = https://youtu.be/abcdefghijk
```

Illustrative response

```json
{
  "success": true,
  "data": {
    "id": 1,
    "instructor_id": 1,
    "title": "Arabic basics",
    "category_id": 1,
    "level_id": 1,
    "description": "Arabic for beginners",
    "thumbnail": "instructor/1/thumbnail/example.jpg",
    "status": "draft"
  }
}
```

### Course.publish

**PATCH** `/api/instructor/courses/{course}/publish`

`CourseController@publish` · Owner · HTTP 200

- Path parameters — course
- Query — None
- Body — No fields. Publishes a draft or reopens an archive.
- Possible errors — 401, 403, 404, 419, 500. No body validation.

Illustrative response

```json
{
  "success": true,
  "data": {
    "id": 1,
    "instructor_id": 1,
    "title": "Arabic basics",
    "category_id": 1,
    "level_id": 1,
    "description": "Arabic for beginners",
    "thumbnail": "instructor/1/thumbnail/example.jpg",
    "status": "published",
    "published_at": "2026-12-17T10:00:00Z"
  }
}
```

### Course.archive

**PATCH** `/api/instructor/courses/{course}/archive`

`CourseController@archive` · Owner · HTTP 200

- Path parameters — course
- Query — None
- Body — No fields. Enrollment history remains intact.
- Possible errors — 401, 403, 404, 419, 500. No body validation.

Illustrative response

```json
{
  "success": true,
  "data": {
    "id": 1,
    "instructor_id": 1,
    "title": "Arabic basics",
    "category_id": 1,
    "level_id": 1,
    "description": "Arabic for beginners",
    "thumbnail": "instructor/1/thumbnail/example.jpg",
    "status": "archived",
    "published_at": null
  }
}
```

### Course.destroy

**DELETE** `/api/instructor/courses/{course}`

`CourseController@destroy` · Owner · HTTP 204

- Path parameters — course
- Query — None
- Body — No fields. Enrollments block deletion.
- Possible errors — 401, 403, 404, 409, 419, 500. No body validation.

Illustrative response

204 No Content. No response body.

## 6. Lesson Management

### Lesson.index

**GET** `/api/instructor/courses/{course}/lessons`

`LessonController@index` · Owner · HTTP 200

- Path parameters — course
- Query — None
- Body — None
- Possible errors — 401, 403, 404, 500. No body validation.

Illustrative response

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "course_id": 1,
      "title": "Greetings",
      "video_url": "https://www.youtube.com/watch?v=abcdefghijk",
      "video_id": "abcdefghijk",
      "embed_url": "https://www.youtube.com/embed/abcdefghijk",
      "duration_seconds": 90,
      "sort_order": 1
    }
  ]
}
```

### Lesson.store

**POST** `/api/instructor/courses/{course}/lessons`

`LessonController@store` · Owner · HTTP 201

- Path parameters — course
- Query — None
- Required inputs — title (max 255), video_url (YouTube), duration_seconds (nonnegative integer). Optional description and next sort_order.
- Possible errors — 401, 403, 404, 419, 422, 500. 422 for invalid fields or constraints listed above.

Illustrative JSON request

```json
{
  "title": "Greetings",
  "duration_seconds": 90,
  "video_url": "https://youtu.be/abcdefghijk"
}
```

Illustrative response

```json
{
  "success": true,
  "data": {
    "id": 1,
    "course_id": 1,
    "title": "Greetings",
    "video_url": "https://www.youtube.com/watch?v=abcdefghijk",
    "video_id": "abcdefghijk",
    "embed_url": "https://www.youtube.com/embed/abcdefghijk",
    "duration_seconds": 90,
    "sort_order": 1
  }
}
```

### Lesson.reorder

**PATCH** `/api/instructor/courses/{course}/lessons/reorder`

`LessonController@reorder` · Owner · HTTP 200

- Path parameters — course
- Query — None
- Required inputs — ids (all lesson IDs in desired order, exactly once)
- Possible errors — 401, 403, 404, 419, 422, 500. 422 for invalid fields or constraints listed above.

Illustrative JSON request

```json
{
  "ids": [
    2,
    1
  ]
}
```

Illustrative response

```json
{
  "success": true,
  "data": [
    {
      "id": 2,
      "course_id": 1,
      "title": "Greetings",
      "video_url": "https://www.youtube.com/watch?v=abcdefghijk",
      "video_id": "abcdefghijk",
      "embed_url": "https://www.youtube.com/embed/abcdefghijk",
      "duration_seconds": 90,
      "sort_order": 1
    },
    {
      "id": 1,
      "course_id": 1,
      "title": "Greetings",
      "video_url": "https://www.youtube.com/watch?v=abcdefghijk",
      "video_id": "abcdefghijk",
      "embed_url": "https://www.youtube.com/embed/abcdefghijk",
      "duration_seconds": 90,
      "sort_order": 2
    }
  ]
}
```

### Lesson.show

**GET** `/api/instructor/courses/{course}/lessons/{lesson}`

`LessonController@show` · Owner · HTTP 200

- Path parameters — course, lesson
- Query — None
- Body — None
- Possible errors — 401, 403, 404, 500. No body validation.

Illustrative response

```json
{
  "success": true,
  "data": {
    "id": 1,
    "course_id": 1,
    "title": "Greetings",
    "video_url": "https://www.youtube.com/watch?v=abcdefghijk",
    "video_id": "abcdefghijk",
    "embed_url": "https://www.youtube.com/embed/abcdefghijk",
    "duration_seconds": 90,
    "sort_order": 1
  }
}
```

### Lesson.update

**PATCH** `/api/instructor/courses/{course}/lessons/{lesson}`

`LessonController@update` · Owner · HTTP 200

- Path parameters — course, lesson
- Query — None
- Optional fields only — title, description, duration_seconds, video_url. Use reorder to move lessons.
- Possible errors — 401, 403, 404, 419, 422, 500. 422 for invalid fields or constraints listed above.

Illustrative JSON request

```json
{
  "title": "Welcome"
}
```

Illustrative response

```json
{
  "success": true,
  "data": {
    "id": 1,
    "course_id": 1,
    "title": "Welcome",
    "video_url": "https://www.youtube.com/watch?v=abcdefghijk",
    "video_id": "abcdefghijk",
    "embed_url": "https://www.youtube.com/embed/abcdefghijk",
    "duration_seconds": 90,
    "sort_order": 1
  }
}
```

### Lesson.destroy

**DELETE** `/api/instructor/courses/{course}/lessons/{lesson}`

`LessonController@destroy` · Owner · HTTP 204

- Path parameters — course, lesson
- Query — None
- Body — No fields. Progress or assessments prevent deletion.
- Possible errors — 401, 403, 404, 409, 419, 500. No body validation.

Illustrative response

204 No Content. No response body.

## 7. Quiz Management

### Quiz.index

**GET** `/api/instructor/courses/{course}/quizzes`

`QuizController@index` · Owner · HTTP 200

- Path parameters — course
- Query — search, status=draft/published, sort_by=id/title/created_at, sort_dir=asc/desc, page, per_page e.g. `?status=draft&page=1`
- Body — None
- Possible errors — 401, 403, 404, 422, 500. 422 for invalid filters or pagination.

Illustrative response

```json
{
  "success": true,
  "data": {
    "current_page": 1,
    "data": [
      {
        "id": 1,
        "course_id": 1,
        "lesson_id": null,
        "type": "course",
        "title": "Final",
        "passing_score": "60.00",
        "max_attempts": 3,
        "time_limit_minutes": 15,
        "status": "draft",
        "questions_count": 1
      }
    ],
    "last_page": 1,
    "per_page": 10,
    "total": 1,
    "next_page_url": null,
    "prev_page_url": null
  }
}
```

### Quiz.store

**POST** `/api/instructor/courses/{course}/quizzes`

`QuizController@store` · Owner · HTTP 201

- Path parameters — course
- Query — None
- Required inputs — title. Optional type=course (default), lesson or exercise. lesson_id required only for lesson and exercise. Optional passing_score 0–100, max_attempts and time_limit_minutes (positive integers).
- Possible errors — 401, 403, 404, 419, 422, 500. 422 for invalid fields or constraints listed above.

Illustrative JSON request

```json
{
  "title": "Final",
  "type": "course",
  "passing_score": 60,
  "max_attempts": 3,
  "time_limit_minutes": 15
}
```

Illustrative response

```json
{
  "success": true,
  "data": {
    "id": 1,
    "course_id": 1,
    "lesson_id": null,
    "type": "course",
    "title": "Final",
    "passing_score": "60.00",
    "max_attempts": 3,
    "time_limit_minutes": 15,
    "status": "draft"
  }
}
```

### Quiz.show

**GET** `/api/instructor/courses/{course}/quizzes/{quiz}`

`QuizController@show` · Owner · HTTP 200

- Path parameters — course, quiz
- Query — None
- Body — None
- Possible errors — 401, 403, 404, 500. No body validation.

Illustrative response

```json
{
  "success": true,
  "data": {
    "id": 1,
    "course_id": 1,
    "lesson_id": null,
    "type": "course",
    "title": "Final",
    "passing_score": "60.00",
    "max_attempts": 3,
    "time_limit_minutes": 15,
    "status": "draft",
    "questions": [
      {
        "id": 1,
        "quiz_id": 1,
        "question_text": "Choose the greeting",
        "question_type": "mcq",
        "options": [
          "مرحبا",
          "كتاب"
        ],
        "correct_answer": {
          "value": "مرحبا"
        },
        "points": 1,
        "sort_order": 1
      }
    ]
  }
}
```

### Quiz.update

**PATCH** `/api/instructor/courses/{course}/quizzes/{quiz}`

`QuizController@update` · Owner · HTTP 200

- Path parameters — course, quiz
- Query — None
- Optional fields only — title, passing_score, max_attempts, time_limit_minutes, status=draft/published. Type and target are immutable.
- Possible errors — 401, 403, 404, 409, 419, 422, 500. 422 for invalid fields or constraints listed above.

Illustrative JSON request

```json
{
  "status": "published"
}
```

Illustrative response

```json
{
  "success": true,
  "data": {
    "id": 1,
    "course_id": 1,
    "lesson_id": null,
    "type": "course",
    "title": "Final",
    "passing_score": "60.00",
    "max_attempts": 3,
    "time_limit_minutes": 15,
    "status": "published"
  }
}
```

### Quiz.destroy

**DELETE** `/api/instructor/courses/{course}/quizzes/{quiz}`

`QuizController@destroy` · Owner · HTTP 204

- Path parameters — course, quiz
- Query — None
- Body — No fields. Attempts prevent deletion.
- Possible errors — 401, 403, 404, 409, 419, 500. No body validation.

Illustrative response

204 No Content. No response body.

### Quiz.attempts

**GET** `/api/instructor/courses/{course}/quizzes/{quiz}/attempts`

`QuizController@attempts` · Owner · HTTP 200

- Path parameters — course, quiz
- Query — student_id, page, per_page e.g. `?student_id={{student_id}}`
- Body — None
- Possible errors — 401, 403, 404, 422, 500. 422 for invalid filters or pagination.

Illustrative response

```json
{
  "success": true,
  "data": {
    "current_page": 1,
    "data": [
      {
        "id": 1,
        "user_id": 2,
        "quiz_id": 1,
        "attempt_number": 1,
        "score": "80.00",
        "is_passed": true,
        "user": {
          "id": 2,
          "name": "Ali"
        }
      }
    ],
    "last_page": 1,
    "per_page": 10,
    "total": 1,
    "next_page_url": null,
    "prev_page_url": null
  }
}
```

### Quiz.attempt

**GET** `/api/instructor/courses/{course}/quizzes/{quiz}/attempts/{attempt}`

`QuizController@attempt` · Owner · HTTP 200

- Path parameters — course, quiz, attempt
- Query — None
- Body — None
- Possible errors — 401, 403, 404, 500. No body validation.

Illustrative response

```json
{
  "success": true,
  "data": {
    "id": 1,
    "user_id": 2,
    "quiz_id": 1,
    "attempt_number": 1,
    "score": "80.00",
    "is_passed": true,
    "user": {
      "id": 2,
      "name": "Ali"
    }
  }
}
```

## 8. Question Management

### Question.store

**POST** `/api/instructor/courses/{course}/quizzes/{quiz}/questions`

`QuestionController@store` · Owner · HTTP 201

- Path parameters — course, quiz
- Query — None
- Required inputs — question_text (max 5000), question_type, correct_answer.value and type-specific options or files. Optional points (1–10000), explanation, sort_order, image_url, audio_url.
- Possible errors — 401, 403, 404, 409, 419, 422, 500. 422 for invalid fields or constraints listed above.

Illustrative JSON request

```json
{
  "question_text": "Choose the greeting",
  "question_type": "mcq",
  "options": [
    "مرحبا",
    "كتاب"
  ],
  "correct_answer": {
    "value": "مرحبا"
  },
  "points": 1
}
```

Illustrative response

```json
{
  "success": true,
  "data": {
    "id": 1,
    "quiz_id": 1,
    "question_text": "Choose the greeting",
    "question_type": "mcq",
    "options": [
      "مرحبا",
      "كتاب"
    ],
    "correct_answer": {
      "value": "مرحبا"
    },
    "points": 1,
    "sort_order": 1
  }
}
```

### Question.reorder

**PATCH** `/api/instructor/courses/{course}/quizzes/{quiz}/questions/reorder`

`QuestionController@reorder` · Owner · HTTP 200

- Path parameters — course, quiz
- Query — None
- Required inputs — ids (all question IDs in desired order, exactly once)
- Possible errors — 401, 403, 404, 409, 419, 422, 500. 422 for invalid fields or constraints listed above.

Illustrative JSON request

```json
{
  "ids": [
    2,
    1
  ]
}
```

Illustrative response

```json
{
  "success": true,
  "data": [
    {
      "id": 2,
      "sort_order": 1
    },
    {
      "id": 1,
      "sort_order": 2
    }
  ]
}
```

### Question.update

**PATCH** `/api/instructor/courses/{course}/quizzes/{quiz}/questions/{question}`

`QuestionController@update` · Owner · HTTP 200

- Path parameters — course, quiz, question
- Query — None
- Optional fields only — Any question fields. The merged answer must remain valid.
- Possible errors — 401, 403, 404, 409, 419, 422, 500. 422 for invalid fields or constraints listed above.

Illustrative JSON request

```json
{
  "points": 2
}
```

Illustrative response

```json
{
  "success": true,
  "data": {
    "id": 1,
    "quiz_id": 1,
    "question_text": "Choose the greeting",
    "question_type": "mcq",
    "options": [
      "مرحبا",
      "كتاب"
    ],
    "correct_answer": {
      "value": "مرحبا"
    },
    "points": 2,
    "sort_order": 1
  }
}
```

### Question.destroy

**DELETE** `/api/instructor/courses/{course}/quizzes/{quiz}/questions/{question}`

`QuestionController@destroy` · Owner · HTTP 204

- Path parameters — course, quiz, question
- Query — None
- Body — None
- Possible errors — 401, 403, 404, 409, 419, 500. No body validation.

Illustrative response

204 No Content. No response body.

## 9. AI

### AI.preview

**POST** `/api/instructor/ai/preview`

`AIController@preview` · Approved, 8/min · HTTP 200

- Path parameters — None
- Query — None
- Required inputs — task and course_id. For quiz/exercise include content (10–20000 characters, not just a URL). For feedback/student-insights require student_id in the course. Optional lesson_id and count 1–20.
- Possible errors — 401, 403, 404, 419, 422, 429, 500, 502, 503. 422 for invalid fields or constraints listed above.

Illustrative JSON request

```json
{
  "task": "quiz",
  "course_id": "{{course_id}}",
  "content": "Arabic greetings and introductions. Hello is مرحبا.",
  "count": 1
}
```

Illustrative response

```json
{
  "success": true,
  "data": {
    "questions": [
      {
        "question_text": "Choose the greeting",
        "question_type": "mcq",
        "options": [
          "مرحبا",
          "كتاب"
        ],
        "correct_answer": {
          "value": "مرحبا"
        }
      }
    ]
  }
}
```

### AI.confirm

**POST** `/api/instructor/courses/{course}/quizzes/{quiz}/ai/confirm`

`AIController@confirm` · Owner · HTTP 201

- Path parameters — course, quiz
- Query — None
- Required inputs — confirmed=true and questions (1–20 edited MCQ or true/false objects). Only an unused draft.
- Possible errors — 401, 403, 404, 409, 419, 422, 500. 422 for invalid fields or constraints listed above.

Illustrative JSON request

```json
{
  "questions": [
    {
      "question_text": "Choose the greeting",
      "question_type": "mcq",
      "options": [
        "مرحبا",
        "كتاب"
      ],
      "correct_answer": {
        "value": "مرحبا"
      },
      "points": 1
    }
  ],
  "confirmed": true
}
```

Illustrative response

```json
{
  "success": true,
  "data": {
    "added": 1
  }
}
```

## 10. Student Management

### Student.index

**GET** `/api/instructor/students`

`StudentController@index` · Approved · HTTP 200

- Path parameters — None
- Query — course_id, search, date_from, date_to, page, per_page e.g. `?course_id={{course_id}}&per_page=10`
- Body — None
- Possible errors — 401, 403, 422, 500. 422 for invalid filters or pagination.

Illustrative response

```json
{
  "success": true,
  "data": {
    "current_page": 1,
    "data": [
      {
        "id": 2,
        "name": "Ali",
        "completed_lessons": 1,
        "lesson_count": 2,
        "average_score": 80,
        "watch_seconds": 720
      }
    ],
    "last_page": 1,
    "per_page": 15,
    "total": 1,
    "next_page_url": null,
    "prev_page_url": null
  }
}
```

### Student.show

**GET** `/api/instructor/students/{student}`

`StudentController@show` · Approved · HTTP 200

- Path parameters — student
- Query — course_id, search, date_from, date_to
- Body — None
- Possible errors — 401, 403, 404, 422, 500. 422 for invalid filters or pagination.

Illustrative response

```json
{
  "success": true,
  "data": {
    "student": {
      "id": 2,
      "name": "Ali",
      "completed_lessons": 1,
      "lesson_count": 2,
      "average_score": 80,
      "watch_seconds": 720
    },
    "courses": [
      {
        "course_id": 1,
        "completion_percentage": 50,
        "course": {
          "id": 1,
          "title": "Arabic basics",
          "lessons_count": 2
        }
      }
    ],
    "progress": [
      {
        "lesson_id": 1,
        "is_completed": 1,
        "watched_seconds": 720
      }
    ],
    "results": [
      {
        "quiz_id": 1,
        "score": "80.00",
        "is_passed": true
      }
    ]
  }
}
```

## 11. Reports and Analytics

### Report.index

**GET** `/api/instructor/reports`

`ReportController@index` · Approved · HTTP 200

- Path parameters — None
- Query — course_id, date_from, date_to, search (student rows), page, per_page e.g. `?date_from=2026-01-01&date_to=2026-12-31`
- Body — None
- Possible errors — 401, 403, 422, 500. 422 for invalid filters or pagination.

Illustrative response

```json
{
  "success": true,
  "data": {
    "course_performance": [
      {
        "id": 1,
        "title": "Arabic basics",
        "enrolled": 1,
        "completed": 0,
        "watch_seconds": 720,
        "completion_rate": 0
      }
    ],
    "most_enrolled_courses": [
      {
        "id": 1,
        "title": "Arabic basics",
        "enrolled": 1,
        "completed": 0,
        "watch_seconds": 720,
        "completion_rate": 0
      }
    ],
    "quiz_performance": [
      {
        "id": 1,
        "title": "Final",
        "type": "course",
        "attempts": 1,
        "average_score": 80
      }
    ],
    "pass_rate": 100,
    "failure_rate": 0,
    "course_completion_rate": 0,
    "total_watch_hours": 0.2,
    "most_watched_lessons": [
      {
        "lesson_id": 1,
        "title": "Greetings",
        "seconds": 720
      }
    ],
    "average_quiz_score": 80,
    "student_performance": {
      "current_page": 1,
      "data": [
        {
          "id": 2,
          "name": "Ali",
          "completed_lessons": 1,
          "lesson_count": 2,
          "average_score": 80,
          "watch_seconds": 720
        }
      ],
      "last_page": 1,
      "per_page": 15,
      "total": 1,
      "next_page_url": null,
      "prev_page_url": null
    }
  }
}
```

### Report.export

**GET** `/api/instructor/reports/export`

`ReportController@export` · Approved · HTTP 200

- Path parameters — None
- Query — course_id, date_from, date_to e.g. `?course_id={{course_id}}`
- Body — None
- Possible errors — 401, 403, 422, 500. 422 for invalid filters or pagination.

Illustrative response

200 text/csv attachment courses.csv with course ID, title, enrollments, completions, seconds and completion percentage.

## 12. Earnings

### Earning.index

**GET** `/api/instructor/earnings`

`EarningController@index` · Approved · HTTP 200

- Path parameters — None
- Query — currency, page (12 per page) e.g. `?currency=USD`
- Body — None
- Possible errors — 401, 403, 422, 500. 422 for invalid filters or pagination.

Illustrative response

```json
{
  "success": true,
  "data": {
    "currency": "USD",
    "total_earnings": 125,
    "monthly_earnings": 125,
    "available_balance": "120.00",
    "pending_withdrawals": 5,
    "approved_withdrawals": 0,
    "reserved": 5,
    "total_withdrawn": 0,
    "watch_seconds": 720,
    "history": {
      "current_page": 1,
      "data": [
        {
          "period_month": "2026-12-01T00:00:00Z",
          "amount": "125.00",
          "watch_percentage": "1.000000"
        }
      ],
      "last_page": 1,
      "per_page": 12,
      "total": 1,
      "next_page_url": null,
      "prev_page_url": null
    }
  }
}
```

## 13. Withdrawal

### Withdrawal.index

**GET** `/api/instructor/withdrawals`

`WithdrawalController@index` · Approved · HTTP 200

- Path parameters — None
- Query — currency, page (15 per page)
- Body — None
- Possible errors — 401, 403, 422, 500. 422 for invalid filters or pagination.

Illustrative response

```json
{
  "success": true,
  "data": {
    "current_page": 1,
    "data": [
      {
        "id": 1,
        "instructor_id": 1,
        "status": "pending",
        "amount": "5.00",
        "currency": "USD",
        "rejection_reason": null
      }
    ],
    "last_page": 1,
    "per_page": 15,
    "total": 1,
    "next_page_url": null,
    "prev_page_url": null
  }
}
```

### Withdrawal.store

**POST** `/api/instructor/withdrawals`

`WithdrawalController@store` · Approved · HTTP 201

- Path parameters — None
- Query — None
- Required inputs — amount (positive, max 10 whole digits and 2 fractional digits). Optional currency. Server assigns pending status.
- Possible errors — 401, 403, 419, 422, 500. 422 for invalid fields or constraints listed above.

Illustrative JSON request

```json
{
  "amount": "5.00",
  "currency": "USD"
}
```

Illustrative response

```json
{
  "success": true,
  "data": {
    "id": 1,
    "instructor_id": 1,
    "status": "pending",
    "amount": "5.00",
    "currency": "USD",
    "rejection_reason": null
  }
}
```

### Withdrawal.show

**GET** `/api/instructor/withdrawals/{withdrawal}`

`WithdrawalController@show` · Approved · HTTP 200

- Path parameters — withdrawal
- Query — None
- Body — None
- Possible errors — 401, 403, 404, 500. No body validation.

Illustrative response

```json
{
  "success": true,
  "data": {
    "id": 1,
    "instructor_id": 1,
    "status": "pending",
    "amount": "5.00",
    "currency": "USD",
    "rejection_reason": null
  }
}
```

## 14. Review

### Review.index

**GET** `/api/instructor/reviews`

`ReviewController@index` · Approved · HTTP 200

- Path parameters — None
- Query — course_id, search (comment), course_rating, instructor_rating (1–5), page, per_page e.g. `?course_id={{course_id}}&course_rating=5`
- Body — None
- Possible errors — 401, 403, 422, 500. 422 for invalid filters or pagination.

Illustrative response

```json
{
  "success": true,
  "data": {
    "average_course_rating": 5,
    "average_instructor_rating": 4,
    "course_rating_distribution": {
      "5": 1
    },
    "instructor_rating_distribution": {
      "4": 1
    },
    "reviews": {
      "current_page": 1,
      "data": [
        {
          "id": 1,
          "course_id": 1,
          "instructor_rating": 4,
          "course_rating": 5,
          "comment": "Clear explanations"
        }
      ],
      "last_page": 1,
      "per_page": 15,
      "total": 1,
      "next_page_url": null,
      "prev_page_url": null
    }
  }
}
```

## 15. Notification

### Notification.index

**GET** `/api/instructor/notifications`

`NotificationController@index` · Approved · HTTP 200

- Path parameters — None
- Query — page (20 per page)
- Body — None
- Possible errors — 401, 403, 422, 500. 422 for invalid filters or pagination.

Illustrative response

```json
{
  "success": true,
  "data": {
    "current_page": 1,
    "data": [
      {
        "id": "c1401e71-d37b-4f75-a4b6-71935a736749",
        "type": "Example",
        "data": {
          "title": "Example message"
        },
        "read_at": null
      }
    ],
    "last_page": 1,
    "per_page": 20,
    "total": 1,
    "next_page_url": null,
    "prev_page_url": null
  }
}
```

### Notification.unread

**GET** `/api/instructor/notifications/unread-count`

`NotificationController@unread` · Approved · HTTP 200

- Path parameters — None
- Query — None
- Body — None
- Possible errors — 401, 403, 500. No body validation.

Illustrative response

```json
{
  "success": true,
  "data": {
    "count": 1
  }
}
```

### Notification.readAll

**PATCH** `/api/instructor/notifications/read-all`

`NotificationController@readAll` · Approved · HTTP 204

- Path parameters — None
- Query — None
- Body — None
- Possible errors — 401, 403, 419, 500. No body validation.

Illustrative response

204 No Content. No response body.

### Notification.read

**PATCH** `/api/instructor/notifications/{notification}/read`

`NotificationController@read` · Approved · HTTP 200

- Path parameters — notification
- Query — None
- Body — None
- Possible errors — 401, 403, 404, 419, 500. No body validation.

Illustrative response

```json
{
  "success": true,
  "data": {
    "id": "c1401e71-d37b-4f75-a4b6-71935a736749",
    "type": "Example",
    "data": {
      "title": "Example message"
    },
    "read_at": "2026-12-17T10:00:00Z"
  }
}
```
