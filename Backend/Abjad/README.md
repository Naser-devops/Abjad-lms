<p align="center"><a href="https://laravel.com" target="_blank"><img src="https://raw.githubusercontent.com/laravel/art/master/logo-lockup/5%20SVG/2%20CMYK/1%20Full%20Color/laravel-logolockup-cmyk-red.svg" width="400" alt="Laravel Logo"></a></p>

<p align="center">
<a href="https://github.com/laravel/framework/actions"><img src="https://github.com/laravel/framework/workflows/tests/badge.svg" alt="Build Status"></a>
<a href="https://packagist.org/packages/laravel/framework"><img src="https://img.shields.io/packagist/dt/laravel/framework" alt="Total Downloads"></a>
<a href="https://packagist.org/packages/laravel/framework"><img src="https://img.shields.io/packagist/v/laravel/framework" alt="Latest Stable Version"></a>
<a href="https://packagist.org/packages/laravel/framework"><img src="https://img.shields.io/packagist/l/laravel/framework" alt="License"></a>
</p>

## Local ABJAD development

Keep Laravel credentials and OAuth secrets in the local backend `.env`. Share
configuration names through `.env.example`. For a custom frontend API origin,
set `VITE_API_URL` in the frontend's ignored `.env.local`.

In the backend directory, create the public storage link after setup if it is
missing, then start Laravel:

```sh
php artisan storage:link
php artisan serve
```

The link points to `storage/app/public`. Instructor application documents use
private storage and are served by the application's authorized download routes.

If PHP emits an upload startup warning, run `php --ini` to find the configuration
used by the CLI. Set `upload_tmp_dir` to a directory writable by that PHP process,
or leave it unset to use the operating system's writable temporary directory.
Keep `log_errors` enabled and direct `error_log` to a writable destination. Set
`display_errors` and `display_startup_errors` to `Off` so warnings stay out of
JSON responses. Restart Laravel after changing PHP configuration.

Start the frontend with `npm run dev` from `Frontend/Abjad`. With default
settings, Vite uses `http://localhost:5173` and calls Laravel at
`http://localhost:8000`.

## Demo data

From `Backend/Abjad`, migrate the local database before loading the sample data.
The demo seeder reuses the existing placement test seeder and can be rerun
without resetting existing records.

```sh
php artisan migrate
php artisan db:seed --class=DemoSeeder
```

All demo accounts use `AbjadDemo2026!`. The seeder runs only in local and
testing environments.

| Demo account | Email | Sign-in page |
| --- | --- | --- |
| Student with a subscription and course progress | `student@abjad.test` | `/login` |
| Student ready to take the placement test | `placement@abjad.test` | `/login` |
| Student eligible for the beginner level exam on a fresh demo database | `graduate@abjad.test` | `/login` |
| Approved instructor | `instructor@abjad.test` | `/instructor/login` |
| Administrator | `admin@abjad.test` | `/admin/login` |

The sample payment and withdrawal are database records for display. The sample
lessons link to public videos by [Arabic 101](https://www.youtube.com/watch?v=j9BwXWpzB1Y)
and [ArabicPod101](https://www.youtube.com/watch?v=hEApCv1bIeg).

## About Laravel

Laravel is a web application framework with expressive, elegant syntax. We believe development must be an enjoyable and creative experience to be truly fulfilling. Laravel takes the pain out of development by easing common tasks used in many web projects, such as:

- [Simple, fast routing engine](https://laravel.com/docs/routing).
- [Powerful dependency injection container](https://laravel.com/docs/container).
- Multiple back-ends for [session](https://laravel.com/docs/session) and [cache](https://laravel.com/docs/cache) storage.
- Expressive, intuitive [database ORM](https://laravel.com/docs/eloquent).
- Database agnostic [schema migrations](https://laravel.com/docs/migrations).
- [Robust background job processing](https://laravel.com/docs/queues).
- [Real-time event broadcasting](https://laravel.com/docs/broadcasting).

Laravel is accessible, powerful, and provides tools required for large, robust applications.

## Learning Laravel

Laravel has the most extensive and thorough [documentation](https://laravel.com/docs) and video tutorial library of all modern web application frameworks, making it a breeze to get started with the framework.

You may also try the [Laravel Bootcamp](https://bootcamp.laravel.com), where you will be guided through building a modern Laravel application from scratch.

If you don't feel like reading, [Laracasts](https://laracasts.com) can help. Laracasts contains thousands of video tutorials on a range of topics including Laravel, modern PHP, unit testing, and JavaScript. Boost your skills by digging into our comprehensive video library.

## Laravel Sponsors

We would like to extend our thanks to the following sponsors for funding Laravel development. If you are interested in becoming a sponsor, please visit the [Laravel Partners program](https://partners.laravel.com).

### Premium Partners

- **[Vehikl](https://vehikl.com/)**
- **[Tighten Co.](https://tighten.co)**
- **[WebReinvent](https://webreinvent.com/)**
- **[Kirschbaum Development Group](https://kirschbaumdevelopment.com)**
- **[64 Robots](https://64robots.com)**
- **[Curotec](https://www.curotec.com/services/technologies/laravel/)**
- **[Cyber-Duck](https://cyber-duck.co.uk)**
- **[DevSquad](https://devsquad.com/hire-laravel-developers)**
- **[Jump24](https://jump24.co.uk)**
- **[Redberry](https://redberry.international/laravel/)**
- **[Active Logic](https://activelogic.com)**
- **[byte5](https://byte5.de)**
- **[OP.GG](https://op.gg)**

## Contributing

Thank you for considering contributing to the Laravel framework! The contribution guide can be found in the [Laravel documentation](https://laravel.com/docs/contributions).

## Code of Conduct

In order to ensure that the Laravel community is welcoming to all, please review and abide by the [Code of Conduct](https://laravel.com/docs/contributions#code-of-conduct).

## Security Vulnerabilities

If you discover a security vulnerability within Laravel, please send an e-mail to Taylor Otwell via [taylor@laravel.com](mailto:taylor@laravel.com). All security vulnerabilities will be promptly addressed.

## License

The Laravel framework is open-sourced software licensed under the [MIT license](https://opensource.org/licenses/MIT).
