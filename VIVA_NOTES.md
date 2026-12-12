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

## 4. Testing, Code Quality, GitHub & Deployment (7 marks)
- **Tests** (`src/__tests__/`, run `npm test`): 13 tests
  - `insights.test.js` — unit tests for the 75% maths and prediction
  - `exportCsv.test.js` — CSV builder
  - `EmptyState.test.jsx`, `HolidaysCard.test.jsx` — component tests with React Testing Library; the API is mocked to test loading, empty and error
  - Vitest is the test runner for Vite projects; `describe / it / expect` are the same as Jest.
- **Folder structure**: `components/` (UI pieces), `pages/`, `context/` (global state), `hooks/`, `utils/` (pure functions), `data/`, `styles/`, `__tests__/`.
- **Production optimisation**: `React.lazy + Suspense` in `App.jsx` (code splitting — each heavy page is its own JS file); `useMemo` / `React.memo` (memoization); `npm run build` gives a minified `dist/`.
- **GitHub**: commit small and often with clear messages (e.g. `feat: add 75% alert`, `test: add insights tests`). Show the commit history in the viva.
- **Deploy**: Vercel / Netlify (build command `npm run build`, output folder `dist`).

## 5. Individual contribution (5 marks)
Be ready to open any file and explain it line by line. Good ones to practise:
1. `utils/insights.js` — how `3 × total − 4 × attended` is derived
2. `hooks/useFetch.js` — the four states and the cleanup
3. `components/CountUp.jsx` — `setInterval` + cleanup
4. `utils/exportCsv.js` — `Blob` and the hidden `<a>` download

## Presentation (5 marks) — suggested order
1. Problem: manual attendance, proxy attendance, students unaware they are below 75%
2. Demo: teacher marks attendance → student sees alert, trend, prediction, holidays → download CSV
3. Tech: React + Context + custom hook + REST API + tests + lazy loading
4. Next step: real backend (Firebase / Supabase) instead of localStorage
