import { Routes, Route } from 'react-router-dom';
import AppShell from './components/layout/AppShell';
import ThemeSync from './components/layout/ThemeSync';
import RequireProfile from './components/common/RequireProfile';
import Landing from './pages/Landing';
import Onboarding from './pages/Onboarding';
import Dashboard from './pages/Dashboard';
import Classroom from './pages/Classroom';
import Lessons from './pages/Lessons';
import LessonPlayer from './pages/LessonPlayer';
import Grammar from './pages/Grammar';
import Vocabulary from './pages/Vocabulary';
import Roleplay from './pages/Roleplay';
import Feedback from './pages/Feedback';
import Progress from './pages/Progress';
import Achievements from './pages/Achievements';
import Settings from './pages/Settings';
import ApiSettings from './pages/ApiSettings';
import Privacy from './pages/Privacy';
import More from './pages/More';

const guard = (el: JSX.Element) => <RequireProfile>{el}</RequireProfile>;

export default function App() {
  return (
    <>
    <ThemeSync />
    <Routes>
      <Route path="lessons/:id" element={<LessonPlayer />} />
      <Route element={<AppShell />}>
        <Route index element={<Landing />} />
        <Route path="onboarding" element={<Onboarding />} />
        <Route path="dashboard" element={guard(<Dashboard />)} />
        <Route path="classroom" element={guard(<Classroom />)} />
        <Route path="lessons" element={<Lessons />} />
        <Route path="grammar" element={<Grammar />} />
        <Route path="vocabulary" element={<Vocabulary />} />
        <Route path="roleplay" element={<Roleplay />} />
        <Route path="feedback" element={guard(<Feedback />)} />
        <Route path="progress" element={guard(<Progress />)} />
        <Route path="achievements" element={guard(<Achievements />)} />
        <Route path="settings" element={<Settings />} />
        <Route path="settings/api" element={<ApiSettings />} />
        <Route path="settings/privacy" element={<Privacy />} />
        <Route path="more" element={<More />} />
        <Route path="*" element={<div><h1 className="text-2xl font-bold">Page not found</h1><p className="mt-2 text-sm">That page does not exist.</p></div>} />
      </Route>
    </Routes>
    </>
  );
}
