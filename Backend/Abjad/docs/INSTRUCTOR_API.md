# Abjad instructor API

[Frontend guide and illustrative request and response examples](INSTRUCTOR_FRONTEND_GUIDE.md)

## Local setup

Apply the two existing instructor migrations in order after review. The refactor has a guard against existing instructor records. If it stops, plan a data migration before proceeding. This phase changes no schema files. Use the existing Sanctum SPA session and enable cookies. The public disk needs the public storage link. The local disk stores documents outside the public directory.

| Setting | Purpose |
| --- | --- |
| APP_ENV | Only local permits bypass |
| INSTRUCTOR_APPROVAL_REQUIRED | Defaults to true. Use false for local development only |
| FRONTEND_URL | Trusted SPA origin, e.g. http://localhost:5173 |
| SANCTUM_STATEFUL_DOMAINS | Include the SPA host and port |
| CORS_ALLOWED_ORIGINS | Include the exact SPA origin |
| GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET | OAuth web client credentials, server only |
| GOOGLE_REDIRECT_URI | Register the exact callback, e.g. http://localhost:8000/api/instructor/google/callback |
| GEMINI_API_KEY, GEMINI_MODEL | Existing server-side Gemini configuration |

Import both JSON files under [postman](postman). Select Abjad Local, set the password locally and update the example IDs. Keep the cookie jar enabled. Use the same hostname in both URLs. Start with GET /sanctum/csrf-cookie, then register and log in. The collection sends Origin, Referer and the decoded XSRF cookie. Choose actual files for multipart requests. File updates use POST with _method=PATCH. Re-fetch the CSRF cookie after logout. Run requests selectively as some delete records or require an application decision.

For Google, navigate in a browser to /api/instructor/google/redirect. Google returns to the callback with a one-time authorization code and session state. The server checks the verified identity, signs in with the instructor guard and redirects to FRONTEND_URL. The browser session is separate from Postman. Existing accounts are never linked by matching an email alone. See [Google web server OAuth](https://developers.google.com/identity/protocols/oauth2/web-server) and [OpenID Connect](https://developers.google.com/identity/openid-connect).

## Permissions and endpoints

Registration and login are public. Logout requires the instructor session, including suspended accounts. Application and profile require an active instructor. All remaining routes additionally require approval unless the local bypass is active. Course-scoped routes check the course owner, lesson, assessment target and question as applicable. Responses normally use success and data. Invalid input returns 422, denied access 403, missing resources 404 and state conflicts 409. Downloads, redirects and 204 responses have distinct bodies.

| Area | Method | URL | Action | Success |
| --- | --- | --- | --- | --- |
| Authentication | POST | `/api/register/instructor` | registerInstructor | 201 |
| Authentication | POST | `/api/login` | login | 200 |
| Authentication | GET | `/api/instructor/google/redirect` | googleRedirect | 302 |
| Authentication | GET | `/api/instructor/google/callback` | googleCallback | 302 |
| Authentication | POST | `/api/instructor/logout` | logout | 204 |
| Application | GET | `/api/instructor/application` | show | 200 |
| Application | POST | `/api/instructor/application` | store | 201 |
| Application | PATCH | `/api/instructor/application` | update | 200 |
| Application | POST | `/api/instructor/application/resubmit` | resubmit | 200 |
| Application | GET | `/api/instructor/application/documents/{document}/{index?}` | downloadDocument | 200 |
| Profile | GET | `/api/instructor/me` | show | 200 |
| Profile | PATCH | `/api/instructor/me` | update | 200 |
| Dashboard | GET | `/api/instructor/dashboard` | instructor | 200 |
| Course Management | GET | `/api/instructor/courses` | index | 200 |
| Course Management | POST | `/api/instructor/courses` | store | 201 |
| Course Management | GET | `/api/instructor/courses/{course}` | show | 200 |
| Course Management | PUT / PATCH | `/api/instructor/courses/{course}` | update | 200 |
| Course Management | PATCH | `/api/instructor/courses/{course}/publish` | publish | 200 |
| Course Management | PATCH | `/api/instructor/courses/{course}/archive` | archive | 200 |
| Course Management | DELETE | `/api/instructor/courses/{course}` | destroy | 204 |
| Lesson Management | GET | `/api/instructor/courses/{course}/lessons` | index | 200 |
| Lesson Management | POST | `/api/instructor/courses/{course}/lessons` | store | 201 |
| Lesson Management | PATCH | `/api/instructor/courses/{course}/lessons/reorder` | reorder | 200 |
| Lesson Management | GET | `/api/instructor/courses/{course}/lessons/{lesson}` | show | 200 |
| Lesson Management | PATCH | `/api/instructor/courses/{course}/lessons/{lesson}` | update | 200 |
| Lesson Management | DELETE | `/api/instructor/courses/{course}/lessons/{lesson}` | destroy | 204 |
| Quiz Management | GET | `/api/instructor/courses/{course}/quizzes` | index | 200 |
| Quiz Management | POST | `/api/instructor/courses/{course}/quizzes` | store | 201 |
| Quiz Management | GET | `/api/instructor/courses/{course}/quizzes/{quiz}` | show | 200 |
| Quiz Management | PATCH | `/api/instructor/courses/{course}/quizzes/{quiz}` | update | 200 |
| Quiz Management | DELETE | `/api/instructor/courses/{course}/quizzes/{quiz}` | destroy | 204 |
| Quiz Management | GET | `/api/instructor/courses/{course}/quizzes/{quiz}/attempts` | attempts | 200 |
| Quiz Management | GET | `/api/instructor/courses/{course}/quizzes/{quiz}/attempts/{attempt}` | attempt | 200 |
| Question Management | POST | `/api/instructor/courses/{course}/quizzes/{quiz}/questions` | store | 201 |
| Question Management | PATCH | `/api/instructor/courses/{course}/quizzes/{quiz}/questions/reorder` | reorder | 200 |
| Question Management | PATCH | `/api/instructor/courses/{course}/quizzes/{quiz}/questions/{question}` | update | 200 |
| Question Management | DELETE | `/api/instructor/courses/{course}/quizzes/{quiz}/questions/{question}` | destroy | 204 |
| AI | POST | `/api/instructor/ai/preview` | preview | 200 |
| AI | POST | `/api/instructor/courses/{course}/quizzes/{quiz}/ai/confirm` | confirm | 201 |
| Student Management | GET | `/api/instructor/students` | index | 200 |
| Student Management | GET | `/api/instructor/students/{student}` | show | 200 |
| Reports and Analytics | GET | `/api/instructor/reports` | index | 200 |
| Reports and Analytics | GET | `/api/instructor/reports/export` | export | 200 |
| Earnings | GET | `/api/instructor/earnings` | index | 200 |
| Withdrawal | GET | `/api/instructor/withdrawals` | index | 200 |
| Withdrawal | POST | `/api/instructor/withdrawals` | store | 201 |
| Withdrawal | GET | `/api/instructor/withdrawals/{withdrawal}` | show | 200 |
| Review | GET | `/api/instructor/reviews` | index | 200 |
| Notification | GET | `/api/instructor/notifications` | index | 200 |
| Notification | GET | `/api/instructor/notifications/unread-count` | unread | 200 |
| Notification | PATCH | `/api/instructor/notifications/read-all` | readAll | 204 |
| Notification | PATCH | `/api/instructor/notifications/{notification}/read` | read | 200 |

## Course access

Only the owner can change a course. Start in draft. Use publish for draft → published and archived → published. Archive removes public visibility and new enrollment without deleting records. Admins can inspect all courses and suspend accounts, with no course write actions. Use the dedicated actions instead of the removed status URLs. An enrollment prevents deletion. Draft lessons and assessments are never student content.

Published course previews and syllabus metadata stay public. POST /api/student/courses/{course}/enroll requires an active student and an active or trialing subscription with starts_at ≤ now < ends_at. Trial bounds also apply when present. The course level sort_order must not exceed the student level. Published protected content enforces these conditions and enrollment. Archived content requires an existing enrollment and a current subscription. The level check is not reapplied to archives. My Courses uses GET /api/student/enrollments and includes course.status even after expiry. Renewal restores access without creating another enrollment.

The lesson list is /api/courses/{course}/lessons. A full lesson adds /{lesson}. All earlier lessons must be complete before opening or completing a later lesson or taking its assessment. POST /api/student/enrollments/{enrollment}/lessons/{lesson}/complete records progress. Student quizzes use /api/student/courses/{course}/quizzes, /{quiz}, /{quiz}/start, /{quiz}/submit and /{quiz}/attempts. Timed quizzes require an attempt_id from /start. Instructor results list submitted attempts only. Both lesson and course targets are included. Only published MCQ and true/false content is automatically graded. Placement and level tests are separate. The current code has no automatic level-completion evaluator. Any future required-course query must exclude unavailable archives for students who cannot enroll.

## Contracts

- Application accepts specialization, experience_years, qualification, a PDF cv and certificates[] (1–8 PDFs, JPGs or PNGs, maximum 5 MiB each). Download cv or certificates/0 by position. Rejected applications may be patched and resubmitted. Status without a record is incomplete. Account suspension is independent of approval.
- Profile image limit is 3 MiB. Course thumbnail and question image_url accept image uploads up to 4 MiB. Question audio_url accepts MP3, WAV or OGG up to 10 MiB. Public uploads return relative paths. Keep server upload limits consistent. Use existing GET /api/categories and /api/levels for selectors.
- Append lessons using title, duration_seconds and a YouTube URL. Reorder with an ids array containing the full ordered list. Generic course writes reject status, published_at and instructor_id. Publish or republish via /publish after adding at least one lesson. A course without lessons returns 409. Use the archive action for courses with enrollments.
- Quiz type defaults to course. For lesson and exercise include lesson_id. Publish via PATCH with status published. Lesson quizzes need 5 questions, course exams 10, exercises at least one. Only unused drafts accept question changes. Reorder via ids. Attempts lock assessment changes. GET quiz includes the answer key for the owner only.
- MCQ needs distinct options and correct_answer.value matching one of them. True/false uses string values true or false. Draft-only ordering uses a permutation of options, matching uses a map keyed by options, fill_blank and pronunciation use reference text, image and listening require the corresponding file. Student quiz routes support published course exams, lesson quizzes and exercises. Only mcq and true_false are graded. A server-side attempt timer and the other graders are still missing.
- AI preview accepts course_id, optional lesson_id, task and relevant content. Use quiz or exercise with a transcript and optional count (1–20). Use feedback or student-insights with student_id or course-insights for aggregated metrics. Avoid personal data in supplied text. Edit the preview and confirm with confirmed=true and questions on an owned draft. Confirmation appends questions. No publication or automatic transcript retrieval.
- Reports accept date_from, date_to (YYYY-MM-DD), course_id and pagination. Enrollment metrics use enrollment dates. Watch time is cumulative for that cohort. Quiz data uses submission dates. Support highlights students with failed attempts. CSV exports course performance. Reviews accept course_id, search, course_rating, instructor_rating and pagination.
- Earnings default to USD and are reported per currency. Stored amounts are assumed to include the instructor allocation. No second 70% multiplier. Available balance subtracts pending and approved withdrawals and any paid withdrawal amount exceeding earnings already marked paid. This assumes both paid totals describe the same settlements. Define eligible watch seconds, payout reconciliation, refund rules, rounding and minimum withdrawals before real payouts. All writers changing a balance should lock the same instructor row. No transfers are made.
- Notification endpoints consume existing database notifications. Future producers should dispatch after commit from Admin/InstructorApplicationController decisions, Student/EnrollmentController enrollment, Student/ReviewController creation and future earnings and withdrawal status writers. These events are not automatically emitted by this phase.

## Integration boundaries

- Email uniqueness includes all three account tables and soft-deleted rows. Laravel validation cannot fully prevent concurrent registrations across different tables.
- Admins can download application documents with authenticated GET /api/admin/instructor-applications/{instructor}/documents/{document}/{index?}. Use cv or certificates/0 for the first certificate. Do not publish private storage paths.
- The local approval bypass affects permission only. Read can_access_dashboard on the profile, including when there is no application.
- Financial totals use existing amounts with no exchange conversion. approved_withdrawals is part of reserved. Automatic monthly revenue distribution and financial transfers are outside this API.
- Changes to older clients include replacing PATCH /api/instructor/courses/{course}/status with publish and archive actions, removing the admin status write, rejecting generic course status fields, and requiring subscriptions for study. PUT and PATCH support course metadata edits.

## Final review inventory

The final review covered 128 existing files plus the new frontend guide. The comparison uses the workspace at the start of this review, including files prepared during the earlier instructor phase.

### Created

- `docs/INSTRUCTOR_FRONTEND_GUIDE.md`

### Updated (47)

- `app/Http/Controllers/Api/Admin/CourseController.php`
- `app/Http/Controllers/Api/Admin/InstructorController.php`
- `app/Http/Controllers/Api/Admin/StudentController.php`
- `app/Http/Controllers/Api/AuthController.php`
- `app/Http/Controllers/Api/Instructor/AIController.php`
- `app/Http/Controllers/Api/Instructor/ApplicationController.php`
- `app/Http/Controllers/Api/Instructor/CourseController.php`
- `app/Http/Controllers/Api/Instructor/DashboardController.php`
- `app/Http/Controllers/Api/Instructor/EarningController.php`
- `app/Http/Controllers/Api/Instructor/LessonController.php`
- `app/Http/Controllers/Api/Instructor/NotificationController.php`
- `app/Http/Controllers/Api/Instructor/ProfileController.php`
- `app/Http/Controllers/Api/Instructor/QuestionController.php`
- `app/Http/Controllers/Api/Instructor/QuizController.php`
- `app/Http/Controllers/Api/Instructor/ReportController.php`
- `app/Http/Controllers/Api/Instructor/ReviewController.php`
- `app/Http/Controllers/Api/Instructor/StudentController.php`
- `app/Http/Controllers/Api/Instructor/WithdrawalController.php`
- `app/Http/Controllers/Api/Public/CourseController.php`
- `app/Http/Controllers/Api/Public/LessonController.php`
- `app/Http/Controllers/Api/Student/DashboardController.php`
- `app/Http/Controllers/Api/Student/EnrollmentController.php`
- `app/Http/Controllers/Api/Student/QuizController.php`
- `app/Http/Middleware/EnsureCourseOwnership.php`
- `app/Http/Middleware/EnsureInstructorApproved.php`
- `app/Http/Requests/Instructor/CourseRequest.php`
- `app/Http/Requests/Instructor/LessonRequest.php`
- `app/Http/Requests/Instructor/ProfileRequest.php`
- `app/Http/Requests/Instructor/QuestionRequest.php`
- `app/Http/Requests/Instructor/QuizRequest.php`
- `app/Http/Resources/Instructor/ProfileResource.php`
- `app/Services/Instructor/Analytics.php`
- `app/Services/Instructor/Assessments.php`
- `app/Services/Instructor/Funds.php`
- `app/Services/Instructor/GoogleOAuth.php`
- `app/Services/Instructor/QuestionData.php`
- `app/Services/Instructor/Uploads.php`
- `bootstrap/app.php`
- `docs/API_DOCUMENTATION.md`
- `docs/INSTRUCTOR_API.md`
- `docs/postman/Abjad_Instructor.postman_collection.json`
- `docs/postman/Abjad_Local.postman_environment.json`
- `routes/api.php`
- `tests/Feature/AdminModuleTest.php`
- `tests/Feature/ApiTest.php`
- `tests/Feature/InstructorTest.php`
- `tests/Feature/SanctumSpaTest.php`

### Verification scope

The final isolated SQLite run passed 59 tests with 579 assertions. Google and Gemini used HTTP fakes. Storage tests used fake disks. This does not test real providers, MySQL lock contention or a running browser SPA. The collection contains 66 requests across 15 folders, covering 52 registered instructor routes and 53 method and path combinations excluding HEAD. The JSON and coverage checks do not imply an executed Postman run.
