import { db } from '../database/db';
import { LESSONS } from '../data/lessons';
import { useSettingsStore } from '../stores/useSettingsStore';

export async function registerServiceWorker(): Promise<boolean> {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return false;
  try { await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`); return true; } catch { return false; }
}
export async function cacheAssets(urls: string[]): Promise<boolean> {
  if (!('serviceWorker' in navigator)) return false;
  const reg = await navigator.serviceWorker.getRegistration();
  if (!reg?.active) return false;
  reg.active.postMessage({ type: 'CACHE_URLS', urls });
  return true;
}
/** Copies the bundled lessons into IndexedDB so they are available offline in the app data layer. */
export async function cacheLessons(): Promise<number> {
  await db.lessons.bulkPut(LESSONS.map((l) => ({ id: l.id, title: l.title, data: l, cachedAt: Date.now() })));
  return LESSONS.length;
}
export const detectNetwork = (): boolean => (typeof navigator === 'undefined' ? true : navigator.onLine);
export async function enableOfflineMode(): Promise<{ lessons: number; modelCached: boolean }> {
  const lessons = await cacheLessons();
  const modelCached = await cacheAssets([`${import.meta.env.BASE_URL}models/aiteacher.vrm`]);
  useSettingsStore.getState().set({ offlineMode: true });
  return { lessons, modelCached };
}
/** The MVP has no cloud backend, so there is nothing to sync. Progress stays on this device. */
export async function syncProgress(): Promise<{ synced: boolean; reason: string }> {
  return { synced: false, reason: 'No cloud backend in this version; progress is stored only on this device.' };
}

interface InstallEvent extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }
let deferred: InstallEvent | null = null;
const listeners = new Set<() => void>();
export function initInstallPrompt() {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e as InstallEvent; listeners.forEach((l) => l()); });
}
export const canInstall = () => deferred !== null;
export const onInstallAvailable = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false;
  await deferred.prompt();
  const r = await deferred.userChoice; deferred = null;
  return r.outcome === 'accepted';
}
