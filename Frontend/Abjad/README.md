# Abjad LMS frontend

The React app uses Vite and the Laravel API in `Backend/Abjad`. Use Node 24 for parity with CI.

## Run locally

From `Frontend/Abjad`, run `npm ci` and `npm run dev`. Start Laravel on http://localhost:8000. Use http://localhost:5173 for React so it matches the Laravel frontend URL, CORS allowlist and Sanctum stateful domains. Use the same hostname for both services.

Copy `.env.example` to `.env.local` if you need to override the API origin or public contact address. Leave `VITE_API_URL` empty to use the local Laravel server during development or the page origin in production. For a separate API, set its origin before building and configure Laravel session cookies and allowed origins for your frontend. Vite embeds `VITE_*` values in the browser bundle. Keep credentials in Laravel only.

## Verify and deploy

Run `npm run lint`, `node --test tests/*.test.js` and `npm run build`. Serve the generated `dist/` directory with SPA fallback to `index.html`. When sharing an origin, route API, Sanctum and storage requests to Laravel before applying that fallback.

## Timed quizzes

To resume after a refresh, start the quiz again in the same tab. The server resumes an active attempt with its remaining time. The browser can restore that student's choices and position from session storage after the server confirms the same attempt. Submitting or timing out clears the draft. If storage is disabled, answers stay in memory and cannot survive a reload.
