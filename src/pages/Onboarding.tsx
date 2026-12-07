import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Field, inputClass } from '../components/common/Field';
import { StudentMemoryService } from '../services/memory/StudentMemoryService';
import { SpeechSynthesisService } from '../services/speech/SpeechSynthesisService';
import { useStudentStore } from '../stores/useStudentStore';

const LANGS = ['Tamil', 'Telugu', 'Kannada', 'Malayalam', 'Hindi', 'Bengali', 'Marathi', 'Other'];
const LEVELS = [['beginner', 'Beginner'], ['elementary', 'Elementary'], ['intermediate', 'Intermediate'], ['upper_intermediate', 'Upper-intermediate'], ['advanced', 'Advanced']] as const;
const GOALS = [['speaking', 'Speak confidently'], ['interviews', 'Job interviews'], ['exams', 'Exams'], ['work', 'Workplace English'], ['general', 'General English']] as const;

export default function Onboarding() {
  const nav = useNavigate();
  const createProfile = useStudentStore((s) => s.createProfile);
  const [form, setForm] = useState({ nickname: '', nativeLanguage: 'Tamil', level: 'beginner', goal: 'speaking', dailyTargetMinutes: 10, preferredVoiceURI: '' });
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState('');
  useEffect(() => { const s = new SpeechSynthesisService(); void s.loadVoices().then(() => setVoices(s.getEnglishVoices())); }, []);
  const set = (k: string, v: string | number) => setForm((f) => ({ ...f, [k]: v }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    const input = { ...form, preferredVoiceURI: form.preferredVoiceURI || null };
    const v = StudentMemoryService.validateProfile(input);
    if (!v.ok) { setErrors(v.errors); return; }
    setErrors({}); setBusy(true); setFail('');
    try { await createProfile(v.data); nav('/dashboard'); }
    catch { setFail('Could not save your profile. Your browser may be blocking local storage (private mode).'); setBusy(false); }
  }
  return (
    <div className="mx-auto max-w-lg space-y-4">
      <h1 className="text-2xl font-bold">Create your profile</h1>
      <Card>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label="Nickname" error={errors.nickname?.[0]}><input className={inputClass} value={form.nickname} maxLength={30} onChange={(e) => set('nickname', e.target.value)} /></Field>
          <Field label="Native language"><select className={inputClass} value={form.nativeLanguage} onChange={(e) => set('nativeLanguage', e.target.value)}>{LANGS.map((l) => <option key={l}>{l}</option>)}</select></Field>
          <Field label="Target language"><input className={inputClass} value="English" disabled readOnly /></Field>
          <Field label="English level"><select className={inputClass} value={form.level} onChange={(e) => set('level', e.target.value)}>{LEVELS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
          <Field label="Learning goal"><select className={inputClass} value={form.goal} onChange={(e) => set('goal', e.target.value)}>{GOALS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
          <Field label="Daily practice target"><select className={inputClass} value={form.dailyTargetMinutes} onChange={(e) => set('dailyTargetMinutes', Number(e.target.value))}>{[5, 10, 15, 20, 30].map((m) => <option key={m} value={m}>{m} minutes</option>)}</select></Field>
          <Field label="Preferred teacher voice"><select className={inputClass} value={form.preferredVoiceURI} onChange={(e) => set('preferredVoiceURI', e.target.value)}>
            <option value="">Automatic</option>{voices.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>)}</select></Field>
          {fail && <p role="alert" className="text-sm text-red-600">{fail}</p>}
          <Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Create profile'}</Button>
        </form>
      </Card>
      <p className="text-xs text-slate-500">Your profile is saved only on this device. We ask for the minimum needed.</p>
    </div>
  );
}
