import { useEffect } from 'react';
import { useSettingsStore } from '../../stores/useSettingsStore';
export default function ThemeSync() {
  const theme = useSettingsStore((s) => s.theme);
  useEffect(() => { document.documentElement.classList.toggle('dark', theme === 'dark'); }, [theme]);
  return null;
}
