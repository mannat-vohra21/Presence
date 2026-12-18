# Presence — React version

The Presence attendance site in React + Vite, with a real **backend** (Express REST API) and a
**PostgreSQL database**. Medical and duty leave can be approved **only by the Dean**.

## Run it

```bash
npm install
npm run dev        # site + API together on http://localhost:5173
npm test           # 40 tests (frontend + API + security)
npm run build      # production build in dist/
npm run reset-db   # wipe the local database and reload the dummy data
```

Node 18 or newer is required. Nothing else to install: the database (PGlite, a full Postgres that
runs inside Node) is created automatically on the first start in `server/data/pgdata`, filled with
the dummy data from `server/seed.js` (takes about 2 seconds).

### Demo accounts (password `123456` for all)

| Role    | Email              | Name / ID                  |
|---------|--------------------|----------------------------|
| Dean    | dean@gmail.com     | Dr. Neha Kapoor · DEAN001  |
| Teacher | john@gmail.com     | John · EMP1001             |
| Teacher | ravi@gmail.com     | Ravi Sharma · EMP1002      |
| Student | riya@gmail.com     | Riya · 21CS114             |
| Student | aarav@gmail.com    | Aarav Malhotra · 21CS101   |
| Student | ishita@gmail.com   | Ishita Bose · 21CS102      |
| Student | karan@gmail.com    | Karan Sethi · 21CS103      |
| Student | priya@gmail.com    | Priya Nambiar · 21CS104    |
| Student | rohan@gmail.com    | Rohan Iyer · 21CS105       |
| Student | sana@gmail.com     | Sana Fatima · 21CS106      |

The dummy data has 15 school days × 4 subjects of submitted registers (dates count back from the day
the database is created) and leave requests in every state: Pending, Approved, Rejected, Expired.

### Demo story (2 minutes)

1. Sign in as **riya@gmail.com**: Computer Networks is **73%**, so the red "below 75%" alert shows.
2. Sign in as **john@gmail.com** (teacher): Riya's medical leave says **Awaiting Dean**; there is no Approve button.
3. Sign in as **dean@gmail.com**: click **Approve** on Riya's medical leave. The toast says
   "8 classes updated in the register".
4. Sign in as Riya again: her absences on those days became **Medical**, Computer Networks is now
   **87%** and the alert turns green.

## Dean-only leave approval

- Students apply for medical leave (with a real certificate upload: PDF / JPG / PNG, up to 2 MB) or duty leave.
- Teachers can **see** every request (read-only, "Awaiting Dean").
- Only the **dean** gets Approve / Reject (+ comment) and can open the certificate.
- The rule is enforced by the **server** (`PATCH /api/leaves/:id` answers 403 for anyone but the dean),
  not only by hiding buttons.
- Approving a leave turns the student's **Absent** marks in that date range into **Medical** / **Duty Leave**,
  so their percentage goes up automatically (`server/leaveRules.js`).
- Pending medical leave still expires after 5 days.
- Dean accounts cannot be created through Sign Up (only student / teacher).

## Security measures

- **Passwords**: bcrypt hashes; the login token is a JWT in an httpOnly cookie (`secure` on Vercel).
- **JWT secret**: `JWT_SECRET` is mandatory on Vercel (the app won't start without it); the built-in fallback only exists for local `npm run dev`.
- **Rate limiting**: 10 wrong passwords per 15 minutes per IP on login and on change-password (then HTTP 429); sign-up is limited to 20 per hour per IP. Successful logins don't count.
- **CSRF**: the cookie is `sameSite=lax`, and every POST / PUT / PATCH / DELETE whose `Origin` header is not our own site is refused with 403.
- **Atomic approval**: the dean's decision and the conversion of absences to Medical / Duty Leave run in one database transaction (all or nothing), and the update only matches a request that is still Pending, so two simultaneous clicks can't both win.
- **Unique ids**: leave requests get a random UUID (`m-3f2a…`), so two requests in the same millisecond can't collide.
- **Demo password**: `DEMO_PASSWORD` sets the password for the seeded demo accounts (default `123456`, for local demos only).
- Certificates are stored inside the database as base64 (fine for a demo, 2 MB cap); for real use move them to object storage.

## Deploy to Vercel

1. Push the project to GitHub, then on vercel.com: **Add New → Project → import the repo**.
   Vercel reads `vercel.json` (build `npm run build`, output `dist`, API in `api/index.js`). Click **Deploy**.
2. Add the database: in the project, open **Storage → Create Database → Neon (Postgres)** → connect it
   to the project. This adds `DATABASE_URL` automatically.
3. **Required:** **Settings → Environment Variables** → add `JWT_SECRET` (any long random text, 32+ characters).
   The server refuses to start on Vercel without it, because a publicly known secret would let anyone forge a dean login.
   Also recommended: add `DEMO_PASSWORD` (before the first request) so the demo accounts don't use `123456`.
4. **Redeploy** (Deployments → ⋯ → Redeploy). On the first request the API creates the tables and loads
   the same dummy data into Neon by itself.

Without step 2 the site still works on Vercel, but it uses a temporary in-memory database, so changes
(new leaves, approvals) can disappear when Vercel restarts the function.

## Project structure

```
api/index.js             Vercel serverless function — hands /api/* to the Express app
vercel.json              Vercel build + routing settings
server/
  app.js                 Express REST API: auth, data, registers, leaves (dean rule), settings
  db.js                  database connection: Neon on Vercel, local PGlite otherwise; creates tables
  seed.js                the dummy data (users, 60 registers, leaves)
  leaveRules.js          approval -> absences become Medical / Duty Leave; 5-day expiry
  reset-db.js            npm run reset-db
  __tests__/api.test.js  API tests (dean-only approval, privacy, register save, CSRF, unique ids, rollback)
  __tests__/security.test.js  rate limit + JWT-secret tests
src/
  main.jsx               entry point (imports style.css)
  App.jsx                providers + every page (rendered from an array)
  styles/style.css       original stylesheet, unchanged
  assets/logo.png        the logo (was an inline base64 image)
  data/images.js         IMAGES array — every image in the app
  data/content.js        arrays for all repeated content (features, tables, sidebars…)
  utils/api.js           api() — fetch wrapper for our backend (Promise based)
  utils/storage.js       localStorage keys + load/save helpers
  utils/format.js        date / percentage formatting
  utils/attendance.js    attendance maths (tally, percentages, per-student)
  context/
    ThemeContext.jsx     dark / light / system theme
    ToastContext.jsx     the bottom-right messages
    RouterContext.jsx    single-page navigation (no reloads)
    AuthContext.jsx      login / sign-up / logout through the API, session cache, roles
    DataContext.jsx      attendance, leaves, decisions, notifications, settings (from the API)
    FilterContext.jsx    topbar search + table search / status filters
  components/            Navbar, Footer, Sidebar, MainArea (topbar), Calculator,
                         Captcha, LeaveCards, Ring, SubjectBars, Heatmap, …
  pages/                 Home, TeacherDashboard, StudentDashboard, Attendance,
                         Medical, DutyLeave, Reports, Settings, Login, Signup
```

## Where each required topic is used

1. **useState()**: all interactive state. Examples: the login/sign-up form fields and busy state (`pages/Login.jsx`, `pages/Signup.jsx`), each register row's status and remark (`pages/Attendance.jsx`), the calculator inputs (`components/Calculator.jsx`), and the mobile menu (`components/Navbar.jsx`).
2. **useContext()**: six contexts in `src/context/` (Theme, Toast, Router, Auth, Data, Filter). Components read them through `useTheme()`, `useToast()`, `useRouter()`, `useAuth()` and `useData()`.
3. **useEffect()**: keeps `<html data-theme>` in sync, listens for `storage` events from other tabs (theme), re-loads data from the API on page switch and window focus, scrolls after a page switch, recalculates the calculator, runs the toast timers, handles the Escape key in the duty-leave modal, and refreshes the account fields in Settings.
4. **Promise**: `utils/api.js` wraps `fetch` (a Promise) for every backend call; `context/AuthContext.jsx` has `wait()`, `login()` and `signup()`, which return Promises. The Login and Signup pages use `Promise.all`, `.then`, `.catch` and `.finally`; the medical form chains `readFileAsDataUrl()` → `addLeave()` → reset.
5. **Images through Array**: `data/images.js` exports the `IMAGES` array, and `components/Brand.jsx` renders it with `.map()` in the navbar and footer. All other repeated blocks also come from arrays in `data/content.js`.
6. **Local Storage**: `utils/storage.js`. It stores the signed-in user (localStorage, or sessionStorage when "Remember me" is unticked — never the password), the theme and the calculator values. Shared data (accounts, registers, leaves, settings) moved to the backend database so every user and device sees the same data.

## Small differences from the original (bug fixes)

- When the captcha is wrong, the message "Captcha does not match" now stays visible. Before, the code wrote the message and then cleared it straight away.
- The **Calculator** links inside the student dashboard now scroll to the calculator. Before, they opened the home page.
- The **Reports** page and the student **My Attendance** view now show the real register data, as the original code's comments describe. Before, a selector matched a sidebar link instead of the report, so these pages always showed demo numbers.
- After logout, pages show the default demo names again. Before, the last user's name and numbers stayed on screen.
- "Showing x of y" counts update as soon as a status filter changes.

## New features

1. **75% Alert** (`components/AttendanceAlert.jsx`): a red banner on the student dashboard lists every subject below 75%; a green one shows when all are safe. The teacher's "Students Below 75%" table now also shows **classes needed for 75%** (formula: `3 × total − 4 × attended`, in `utils/insights.js`).
2. **Attendance Prediction** (`components/PredictionCard.jsx`): takes your last 10 classes as your recent habit and predicts your end-semester % as `(attended + recentRate × remaining) ÷ (total + remaining)`. Shows the trend (improving / dropping), the zone, and how many classes you can miss or must attend.
3. **CSV Export** (`utils/exportCsv.js`): builds a CSV from an array and downloads it with a `Blob`. Buttons: Reports → Export CSV (teacher, one row per student), Reports → Download My Report (student), and Export CSV on the teacher's "Below 75%" table. Opens in Excel / Google Sheets.

`style.css` has two small additions at the end (`.callout.danger`, `.callout.safe`).

## Frontend polish + rubric items

- **Animations**: count-up numbers (`CountUp.jsx`), filling ring (`Ring.jsx`), confetti when the teacher submits attendance or a student has every subject above 75% (`utils/confetti.js`).
- **Skeleton loading** (`Skeleton.jsx`) and **empty states** (`EmptyState.jsx`).
- **Trend chart** in plain SVG (`TrendChart.jsx`).
- **REST API**: upcoming holidays via the custom hook `hooks/useFetch.js` (loading / error / empty / success).
- **Performance**: `React.lazy` code splitting, `useMemo`, `React.memo`.
- **Tests**: `npm test` (Vitest + React Testing Library).
- **Responsive**: mobile-first CSS, tables scroll sideways on phones, 44px tap targets.
- See `VIVA_NOTES.md` for a rubric-by-rubric explanation.
