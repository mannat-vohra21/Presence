# Presence — React version

The same Presence attendance site (same design, same pages, same features), rebuilt in React with Vite.
The stylesheet is the original `style.css`, unchanged, and localStorage uses the same keys as before.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
```

Node 18 or newer is required.

Demo accounts (created automatically on first load):

| Role    | Email          | Password |
|---------|----------------|----------|
| Teacher | john@gmail.com | 123456   |
| Student | riya@gmail.com | 123456   |

## Project structure

```
src/
  main.jsx               entry point (imports style.css)
  App.jsx                providers + every page (rendered from an array)
  styles/style.css       original stylesheet, unchanged
  assets/logo.png        the logo (was an inline base64 image)
  data/images.js         IMAGES array — every image in the app
  data/content.js        arrays for all repeated content (features, tables, sidebars…)
  utils/storage.js       localStorage keys + load/save helpers
  utils/format.js        date / percentage formatting
  utils/attendance.js    attendance maths (tally, percentages, per-student)
  context/
    ThemeContext.jsx     dark / light / system theme
    ToastContext.jsx     the bottom-right messages
    RouterContext.jsx    single-page navigation (no reloads)
    AuthContext.jsx      users, session, Promise-based login / sign-up
    DataContext.jsx      attendance, leaves, decisions, notifications, settings
    FilterContext.jsx    topbar search + table search / status filters
  components/            Navbar, Footer, Sidebar, MainArea (topbar), Calculator,
                         Captcha, LeaveCards, Ring, SubjectBars, Heatmap, …
  pages/                 Home, TeacherDashboard, StudentDashboard, Attendance,
                         Medical, DutyLeave, Reports, Settings, Login, Signup
```

## Where each required topic is used

1. **useState()**: all interactive state. Examples: the login/sign-up form fields and busy state (`pages/Login.jsx`, `pages/Signup.jsx`), each register row's status and remark (`pages/Attendance.jsx`), the calculator inputs (`components/Calculator.jsx`), and the mobile menu (`components/Navbar.jsx`).
2. **useContext()**: six contexts in `src/context/` (Theme, Toast, Router, Auth, Data, Filter). Components read them through `useTheme()`, `useToast()`, `useRouter()`, `useAuth()` and `useData()`.
3. **useEffect()**: keeps `<html data-theme>` in sync, listens for `storage` events from other tabs, scrolls after a page switch, recalculates the calculator, runs the toast timers, handles the Escape key in the duty-leave modal, and refreshes the account fields in Settings.
4. **Promise**: `context/AuthContext.jsx` has `wait()`, `serverLogin()` and `serverSignup()`, which return Promises. The Login and Signup pages use `Promise.all`, `.then`, `.catch` and `.finally`.
5. **Images through Array**: `data/images.js` exports the `IMAGES` array, and `components/Brand.jsx` renders it with `.map()` in the navbar and footer. All other repeated blocks also come from arrays in `data/content.js`.
6. **Local Storage**: `utils/storage.js`. It stores users, the session (localStorage, or sessionStorage when "Remember me" is unticked), the theme, attendance registers, medical and duty leaves, approval decisions, calculator values, settings, language and the notification "seen" marker.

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
