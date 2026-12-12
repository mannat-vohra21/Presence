import { Suspense, lazy } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { RouterProvider } from './context/RouterContext';
import { AuthProvider } from './context/AuthContext';
import { DataProvider } from './context/DataContext';

import PageLoader from './components/PageLoader';
import Navbar from './components/Navbar';
import Page from './components/Page';

import Home from './pages/Home';
const TeacherDashboard = lazy(() => import('./pages/TeacherDashboard'));
const StudentDashboard = lazy(() => import('./pages/StudentDashboard'));
const Medical = lazy(() => import('./pages/Medical'));
const Attendance = lazy(() => import('./pages/Attendance'));
const Reports = lazy(() => import('./pages/Reports'));
const Settings = lazy(() => import('./pages/Settings'));
import Signup from './pages/Signup';
import Login from './pages/Login';
const DutyLeave = lazy(() => import('./pages/DutyLeave'));

/* Heavy pages are lazy-loaded (code splitting): their JS downloads only when needed. */
/* page key -> component, rendered through one array */
const PAGES = [
  ['home', Home],
  ['teacher', TeacherDashboard],
  ['student', StudentDashboard],
  ['medical', Medical],
  ['attendance', Attendance],
  ['reports', Reports],
  ['settings', Settings],
  ['signup', Signup],
  ['login', Login],
  ['duty-leave', DutyLeave],
];

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <RouterProvider>
          <AuthProvider>
            <DataProvider>
              <PageLoader />
              <Navbar />
              <div id="app">
                {PAGES.map(([name, Component]) => (
                  <Page key={name} name={name}>
                    <Suspense fallback={<div className="page-wrap"><div className="skeleton"></div></div>}>
                      <Component />
                    </Suspense>
                  </Page>
                ))}
              </div>
            </DataProvider>
          </AuthProvider>
        </RouterProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
