import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Field, inputClass } from '../components/common/Field';
import { useSettingsStore } from '../stores/useSettingsStore';
import { SpeechSynthesisService } from '../services/speech/SpeechSynthesisService';
import { enableOfflineMode } from '../utils/pwa';

export default function Settings() {
  const s = useSettingsStore();
  const synth = useRef(new SpeechSynthesisService());
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [msg, setMsg] = useState('');
  useEffect(() => { void synth.current.loadVoices().then(() => setVoices(synth.current.getEnglishVoices())); }, []);
  const test = () => { const v = synth.current; v.selectVoice(s.voiceURI); v.setRate(s.speechRate); v.setPitch(s.speechPitch); v.speak('Hello! I am your English teacher.'); };
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Settings</h1>
      <Card>
        <h2 className="font-semibold">Theme</h2>
        <div className="mt-3 flex gap-2">
          <Button variant={s.theme === 'light' ? 'primary' : 'secondary'} onClick={() => s.setTheme('light')} aria-pressed={s.theme === 'light'}>Light</Button>
          <Button variant={s.theme === 'dark' ? 'primary' : 'secondary'} onClick={() => s.setTheme('dark')} aria-pressed={s.theme === 'dark'}>Dark</Button>
        </div>
      </Card>
      <Card className="space-y-3">
        <h2 className="font-semibold">Teacher voice</h2>
        {!SpeechSynthesisService.isSupported() && <p className="text-sm text-amber-700">Speech output is not supported in this browser.</p>}
        <Field label="Voice"><select className={inputClass} value={s.voiceURI ?? ''} onChange={(e) => s.set({ voiceURI: e.target.value || null })}><option value="">Automatic</option>{voices.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>)}</select></Field>
        <Field label={`Speed: ${s.speechRate.toFixed(2)}`}><input type="range" min={0.5} max={1.5} step={0.05} value={s.speechRate} onChange={(e) => s.set({ speechRate: Number(e.target.value) })} /></Field>
        <Field label={`Pitch: ${s.speechPitch.toFixed(1)}`}><input type="range" min={0.5} max={1.5} step={0.1} value={s.speechPitch} onChange={(e) => s.set({ speechPitch: Number(e.target.value) })} /></Field>
        <Button variant="secondary" onClick={test}>Test voice</Button>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s.soundEffects} onChange={(e) => s.set({ soundEffects: e.target.checked })} />Sound effects</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s.explainInNative} onChange={(e) => s.set({ explainInNative: e.target.checked })} />Ask Personal AI to explain in my native language too</label>
      </Card>
      <Card>
        <h2 className="font-semibold">Offline</h2>
        <p className="text-sm text-slate-500">Save lessons and the teacher model for offline use (works after the app is installed or loaded once).</p>
        <Button className="mt-2" variant="secondary" onClick={() => void enableOfflineMode().then((r) => setMsg(`Saved ${r.lessons} lessons.${r.modelCached ? ' Teacher model queued for offline use.' : ' Reload once so the service worker can cache the model.'}`)).catch(() => setMsg('Could not enable offline mode.'))}>Enable offline mode</Button>
        {msg && <p role="status" className="mt-2 text-sm">{msg}</p>}
      </Card>
      <Card><ul className="space-y-2 text-sm">
        <li><Link className="text-brand-600 underline dark:text-violet-soft" to="/settings/api">API configuration (Personal AI)</Link></li>
        <li><Link className="text-brand-600 underline dark:text-violet-soft" to="/settings/privacy">Privacy &amp; data</Link></li>
        <li><Link className="text-brand-600 underline dark:text-violet-soft" to="/achievements">Achievements</Link> · <Link className="underline" to="/feedback">Feedback</Link></li>
      </ul></Card>
    </div>
  );
}
