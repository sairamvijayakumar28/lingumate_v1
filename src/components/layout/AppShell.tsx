import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Download, GraduationCap, Home, BookOpen, BarChart3, MoreHorizontal, Mic, Moon, Sun, WifiOff } from 'lucide-react';
import { NAV_GROUPS, LEARN_PATHS } from '../../app/routes';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { useOnline } from '../../hooks/useOnline';
import { canInstall, onInstallAvailable, promptInstall } from '../../utils/pwa';
import { buttonClasses } from '../common/Button';
import StatsBar from './StatsBar';
import { useProgressStore } from '../../stores/useProgressStore';

const PUBLIC_PATHS = ['/', '/onboarding'];
const side = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 rounded-xl border-2 px-3 py-2 text-xs font-extrabold uppercase tracking-wide transition ${isActive ? 'border-sky-300 bg-sky-100 text-sky-600 dark:border-sky-400/40 dark:bg-sky-500/15 dark:text-sky-300' : 'border-transparent text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10'}`;
const tab = (active: boolean) =>
  `flex flex-1 flex-col items-center gap-0.5 py-1 text-[11px] font-bold ${active ? 'text-duo-blue' : 'text-slate-400'}`;

function ThemeButton() {
  const { theme, toggleTheme } = useSettingsStore();
  return (
    <button type="button" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
      className="rounded-xl p-2 hover:bg-slate-200/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:hover:bg-white/10">
      {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </button>
  );
}
function Logo() { return <Link to="/" className="flex items-center gap-2 text-lg font-extrabold text-brand-500"><GraduationCap className="h-7 w-7" aria-hidden />LinguaMate AI</Link>; }

export default function AppShell() {
  const theme = useSettingsStore((s) => s.theme);
  const online = useOnline();
  const { pathname } = useLocation();
  const [installable, setInstallable] = useState(canInstall());
  useEffect(() => { document.documentElement.classList.toggle('dark', theme === 'dark'); }, [theme]);
  const { pathname: path } = useLocation();
  useEffect(() => { void useProgressStore.getState().refresh(); }, [path]);
  useEffect(() => onInstallAvailable(() => setInstallable(true)), []);
  const isPublic = PUBLIC_PATHS.includes(pathname);

  const offline = !online && (
    <div role="status" className="flex items-center justify-center gap-2 bg-amber-100 py-1 text-xs text-amber-900"><WifiOff className="h-3 w-3" />You are offline. Lessons, grammar and vocabulary still work; AI chat and voice may not.</div>
  );
  const skip = <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:p-2">Skip to content</a>;

  if (isPublic) {
    return (
      <div className="flex min-h-screen flex-col">{skip}
        <header className="border-b border-slate-200 bg-white/80 backdrop-blur dark:border-white/10 dark:bg-navy-900/80" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3"><Logo /><div className="flex items-center gap-2"><Link to="/dashboard" className="rounded-xl px-3 py-1.5 text-sm font-medium hover:bg-slate-200/60 dark:hover:bg-white/10">Dashboard</Link><ThemeButton /></div></div>
          {offline}
        </header>
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6"><Outlet /></main>
      </div>
    );
  }

  const learnActive = LEARN_PATHS.some((p) => pathname.startsWith(p));
  return (
    <div className="min-h-screen lg:pl-64">{skip}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col gap-4 border-r border-slate-200 bg-white p-4 lg:flex dark:border-white/10 dark:bg-navy-800" aria-label="Sidebar">
        <Logo />
        <Link to="/classroom" className={`${buttonClasses('primary')} w-full`}><Mic className="h-4 w-4" />Talk to teacher</Link>
        <nav aria-label="Main" className="flex-1 space-y-4 overflow-y-auto">
          {NAV_GROUPS.map((g) => (
            <div key={g.title}><p className="mb-1 px-3 text-xs font-semibold uppercase tracking-wide text-slate-400">{g.title}</p>
              <div className="space-y-0.5">{g.items.map(({ path, label, icon: Icon }) => <NavLink key={path} to={path} className={side}><Icon className="h-4 w-4" aria-hidden />{label}</NavLink>)}</div></div>
          ))}
        </nav>
        <div className="flex items-center justify-between">
          {installable ? <button type="button" onClick={() => promptInstall().then(() => setInstallable(canInstall()))} className="flex items-center gap-1 rounded-xl px-2 py-1.5 text-sm hover:bg-slate-200/60 dark:hover:bg-white/10"><Download className="h-4 w-4" />Install app</button> : <span />}
          <ThemeButton />
        </div>
      </aside>

      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/85 backdrop-blur lg:hidden dark:border-white/10 dark:bg-navy-900/85" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <div className="flex items-center justify-between gap-2 px-4 py-2"><Logo /><div className="flex items-center gap-2"><StatsBar /><ThemeButton /></div></div>
        {offline}
      </header>
      {!online && <div className="hidden lg:block">{offline}</div>}

      <main id="main" className="mx-auto w-full max-w-6xl px-4 py-4 pb-28 lg:pb-8"><div className="mb-3 hidden justify-end lg:flex"><StatsBar /></div><Outlet /></main>

      <nav aria-label="Mobile" className="fixed inset-x-0 bottom-0 z-30 flex items-end border-t border-slate-200 bg-white/95 px-2 pt-1 backdrop-blur lg:hidden dark:border-white/10 dark:bg-navy-900/95" style={{ paddingBottom: 'calc(0.25rem + env(safe-area-inset-bottom))' }}>
        <NavLink to="/dashboard" className={({ isActive }) => tab(isActive)}><Home className="h-5 w-5" />Home</NavLink>
        <NavLink to="/lessons" className={() => tab(learnActive)}><BookOpen className="h-5 w-5" />Learn</NavLink>
        <NavLink to="/classroom" aria-label="Talk to teacher" className="-mt-5 flex flex-1 flex-col items-center gap-0.5 text-[11px] font-bold text-brand-600">
          <span className="flex h-14 w-14 items-center justify-center rounded-full border-b-4 border-brand-600 bg-brand-500 text-white shadow-lg"><Mic className="h-6 w-6" /></span>Talk
        </NavLink>
        <NavLink to="/progress" className={({ isActive }) => tab(isActive)}><BarChart3 className="h-5 w-5" />Progress</NavLink>
        <NavLink to="/more" className={({ isActive }) => tab(isActive || ['/settings', '/achievements', '/feedback'].some((p) => pathname.startsWith(p)))}><MoreHorizontal className="h-5 w-5" />More</NavLink>
      </nav>
    </div>
  );
}
