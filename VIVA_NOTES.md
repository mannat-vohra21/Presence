# Viva Notes — Presence (Front End Engineering-II rubric)

Read this before the viva. For every rubric item: **where** it is in the project and **what to say** in simple words.

## 1. UI Design, Responsive Styling & Core JS (8 marks)
- **Mobile-first CSS**: `style.css` starts with phone styles; `@media (min-width: 641px / 981px / 1181px)` add tablet and desktop layouts. Say: "I design for the smallest screen first, then add rules for bigger screens."
- **Flexbox + Grid**: `.grid-2`, `.grid-3`, `.stat-grid` use CSS Grid; `.page-head`, `.callout`, `.calc-result-row` use Flexbox.
- **CSS variables**: `--accent`, `--danger` etc. give dark/light theme from one place.
- **SVG charts** (`TrendChart.jsx`): `viewBox` makes the chart resize on any screen.
- **ES6+ used**: modules (`import/export`), arrow functions, destructuring (`const { data, loading } = useFetch(...)`), spread (`{ ...state, retry }`), template strings, Promises (login), async/await (`useFetch.js`).

## 2. React Architecture, Components, Routing & State (10 marks)
- **Components + props**: `Ring`, `StatCard`, `EmptyState`, `AttendanceAlert`, `PredictionCard`, `TrendChart`, `HolidaysCard`.
- **Composition**: pages are built from small components (`StudentDashboard` = alert + stats + charts + cards).
- **Hooks**
  - `useState` — `remaining` classes input in `PredictionCard`
  - `useEffect` — count-up timer in `CountUp`, confetti in `StudentDashboard`, fetch in `useFetch` (with cleanup)
  - `useRef` — `AbortController` in `useFetch`, form refs in `Login`
  - `useMemo` — prediction maths in `PredictionCard`
  - `useCallback` — `retry` in `useFetch`
  - `React.memo` — `TrendChart` (re-draws only when `recs` changes)
  - **Custom hook** — `useFetch`
- **Routing**: `RouterContext.jsx` keeps the current page + an anchor (`navigate('student', 'calculator')`). Say: "I built a small router with Context; with React Router the idea is the same."
- **Global state (Context API)**: `ThemeContext`, `ToastContext`, `RouterContext`, `AuthContext`, `DataContext`. Say: "Context avoids passing props through many levels (prop drilling)."
- **Controlled forms + validation**: `Login.jsx`, `Signup.jsx` — input value comes from state, `onChange` updates it, validation runs before the Promise-based login.

## 3. REST API & Async Workflows (5 marks)
- `hooks/useFetch.js` + `components/HolidaysCard.jsx` → calls `https://date.nager.at/api/v3/NextPublicHolidays/IN` (free, no key).
- **All 4 states**: loading (skeleton) → success (list) → empty (`EmptyState`) → error (message + "Try again").
- Say: "`fetch` returns a Promise. With `async/await` I wait for it. `try/catch` handles failures. `res.ok` checks the HTTP status. `AbortController` cancels the request if the user leaves the page."

## 3b. Backend, Database & the Dean rule
- **Where**: `server/app.js` (Express REST API), `server/db.js` (PostgreSQL), `server/seed.js` (dummy data), `api/index.js` (Vercel).
- **Request flow**: React page → `useData()` / `useAuth()` → `api()` in `utils/api.js` (`fetch`) → `/api/...` → Express route → SQL query → JSON back → `setData` → React re-renders.
- **Database**: PostgreSQL. Locally it is **PGlite** (Postgres running inside Node, stored in `server/data/pgdata`); on Vercel it is **Neon** (cloud Postgres). Same SQL for both; `db.js` picks one from `DATABASE_URL`.
- **Tables**: `users`, `registers`, `leaves`, `decisions`, `user_settings`.
- **Login security**: passwords are hashed with **bcrypt** (never stored as text). After login the server sets a **JWT** in an **httpOnly cookie**, so page JavaScript cannot read it. Every API route checks it (`auth` middleware).
- **Roles**: student / teacher / dean. Say: "The UI hides buttons, but the real check is on the server. `only('dean')` on `PATCH /api/leaves/:id` returns **403 Forbidden** for a teacher or student, even if they call the API directly."
- **Auto-fix attendance**: when the dean approves, `convertAbsences()` (`server/leaveRules.js`) changes the student's `a` (Absent) marks in those dates to `m` / `d`. `pctOf()` counts M and D as attended, so the percentage rises.
- **Privacy**: a student's `/api/data` only contains *their own* row of each register and *their own* leaves.
- **Status codes used**: 200 OK, 201 Created, 400 bad input, 401 not signed in, 403 not allowed, 404 not found, 409 already decided / email taken, 413 file too big.

## 4. Testing, Code Quality, GitHub & Deployment (7 marks)
- **Tests** (`src/__tests__/` + `server/__tests__/`, run `npm test`): 23 tests
  - `server/__tests__/api.test.js` — 10 API tests: wrong password, no dean sign-up, teacher/student get 403 on approval, dean approval raises the %, students see only their own data
  - `insights.test.js` — unit tests for the 75% maths and prediction
  - `exportCsv.test.js` — CSV builder
  - `EmptyState.test.jsx`, `HolidaysCard.test.jsx` — component tests with React Testing Library; the API is mocked to test loading, empty and error
  - Vitest is the test runner for Vite projects; `describe / it / expect` are the same as Jest.
- **Folder structure**: `components/` (UI pieces), `pages/`, `context/` (global state), `hooks/`, `utils/` (pure functions), `data/`, `styles/`, `__tests__/`.
- **Production optimisation**: `React.lazy + Suspense` in `App.jsx` (code splitting — each heavy page is its own JS file); `useMemo` / `React.memo` (memoization); `npm run build` gives a minified `dist/`.
- **GitHub**: commit small and often with clear messages (e.g. `feat: add 75% alert`, `test: add insights tests`). Show the commit history in the viva.
- **Deploy**: Vercel — `vercel.json` builds the site to `dist/` and runs `api/index.js` as a serverless function; Neon Postgres added from Vercel Storage (see README → Deploy to Vercel).

## 5. Individual contribution (5 marks)
Be ready to open any file and explain it line by line. Good ones to practise:
1. `utils/insights.js` — how `3 × total − 4 × attended` is derived
2. `hooks/useFetch.js` — the four states and the cleanup
3. `components/CountUp.jsx` — `setInterval` + cleanup
4. `utils/exportCsv.js` — `Blob` and the hidden `<a>` download

## Presentation (5 marks) — suggested order
1. Problem: manual attendance, proxy attendance, students unaware they are below 75%
2. Demo (accounts in README, password `123456`):
   - **riya@gmail.com** → Computer Networks 73%, red alert, trend, prediction, holidays
   - **john@gmail.com** (teacher) → marks attendance; Riya's medical leave shows "Awaiting Dean" (no Approve button)
   - **dean@gmail.com** → Approve Riya's leave → "8 classes updated in the register"
   - **riya@gmail.com** again → Computer Networks 87%, alert is green → download CSV
3. Tech: React + Context + custom hook + Express REST API + PostgreSQL + JWT/bcrypt + tests + lazy loading
4. Next step: email notifications to the student when the dean decides; timetable-based predictions

## 3c. Security hardening (extra talking points)
- **Rate limiting** (`express-rate-limit`, `server/app.js`): 10 failed logins / 15 min / IP → HTTP 429. Say: "This stops someone guessing passwords by trying thousands of times."
- **CSRF guard**: state-changing requests must have an `Origin` that matches our own host. Say: "Another website can't make a logged-in dean's browser approve a leave."
- **JWT secret**: mandatory on Vercel, so nobody can forge a dean token.
- **Transaction** (`transaction()` in `server/db.js`): approving a leave + converting absences is all-or-nothing (BEGIN / COMMIT / ROLLBACK).
- **UUID ids**: `crypto.randomUUID()` instead of the timestamp, so ids never collide.
- **Tests**: `Login.test.jsx` (captcha, success, error), `MedicalForm.test.jsx` (validation + upload), `security.test.js` (429 + secret check).
