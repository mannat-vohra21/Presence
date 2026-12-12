import Sidebar from './Sidebar';
import MainArea from './MainArea';

/* Sidebar + main area used by every dashboard-style page. */
export default function AppShell({ sidebarLabel, sidebar, placeholder, chip, children }) {
  return (
    <div className="app-shell">
      <Sidebar label={sidebarLabel} groups={sidebar} />
      <MainArea placeholder={placeholder} chip={chip}>{children}</MainArea>
    </div>
  );
}
