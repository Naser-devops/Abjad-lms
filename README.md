# Abjad | أبجد

Abjad is a learning platform for people studying Arabic as a second language. Learners can browse courses by category and level, take a placement test, and follow their progress through lessons and quizzes. Instructors manage courses, lessons, and assessments. Administrators manage users, instructor approvals, and subscription plans. The public interface supports Arabic and English, with light and dark themes.

## Run locally

Install PHP 8.2 or newer with `pdo_sqlite` enabled, Composer 2, and Node.js 24 with npm. The default local database is SQLite.

### Start Laravel

From the repository root, open a terminal for the API.

```sh
cd Backend/Abjad
composer install
```

Prepare the local files using the commands for your shell. These commands preserve an existing `.env` and database file.

**PowerShell**

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
if (-not (Test-Path database/database.sqlite)) { New-Item -ItemType File database/database.sqlite }
```

**Bash or Git Bash**

```sh
test -f .env || cp .env.example .env
test -f database/database.sqlite || touch database/database.sqlite
```

If `APP_KEY` is empty in `.env`, generate it once with `php artisan key:generate`. Run the migrations, create the public storage link if it is missing, and start the API.

```sh
php artisan migrate
php artisan storage:link
php artisan serve --host=localhost --port=8000
```

### Start React

From the repository root, open a second terminal.

```sh
cd Frontend/Abjad
npm ci
npm run dev -- --host localhost --port 5173 --strictPort
```

Open [Abjad](http://localhost:5173). The frontend uses [the Laravel API origin](http://localhost:8000) by default. Use `localhost` consistently for both services so Sanctum session cookies work. For a custom API origin, set `VITE_API_URL` in `Frontend/Abjad/.env.local` and make sure the backend's `FRONTEND_URL`, `CORS_ALLOWED_ORIGINS`, and `SANCTUM_STATEFUL_DOMAINS` match your local setup.

## Load the demo data

From `Backend/Abjad`, run the migrations before the seeder. You can do this in a separate terminal while the servers are running.

```sh
php artisan migrate
php artisan db:seed --class=DemoSeeder
```

`DemoSeeder` runs in `local` and `testing` and reuses the existing 15-question placement test seeder. It adds sample courses, lessons, accounts, enrollments, progress, and reviews. You can run it again without resetting the database or duplicating its records. Sample payments are records for the demo.

### Demo accounts

All local demo accounts use the password `AbjadDemo2026!`.

| Account | Email | Sign in |
| --- | --- | --- |
| Student with a subscription and course progress | `student@abjad.test` | [Student login](http://localhost:5173/login) |
| Student ready for the placement test | `placement@abjad.test` | [Student login](http://localhost:5173/login) |
| Student eligible for the beginner exam on a fresh demo database | `graduate@abjad.test` | [Student login](http://localhost:5173/login) |
| Student with a pending subscription | `subscriber@abjad.test` | [Student login](http://localhost:5173/login) |
| Approved instructor | `instructor@abjad.test` | [Instructor login](http://localhost:5173/instructor/login) |
| Approved conversation instructor | `instructor.conversation@abjad.test` | [Instructor login](http://localhost:5173/instructor/login) |
| Administrator | `admin@abjad.test` | [Admin login](http://localhost:5173/admin/login) |

The demo also includes a pending instructor application for `applicant@abjad.test` to review from the admin dashboard. The demo accounts use email and password, so Google OAuth setup is optional for the demo.

See the [backend README](Backend/Abjad/README.md) for additional configuration and the [frontend README](Frontend/Abjad/README.md) for frontend development notes.
