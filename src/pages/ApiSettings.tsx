import { useState } from 'react';
import { Eye, EyeOff, ShieldAlert } from 'lucide-react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Field, inputClass } from '../components/common/Field';
import { useAIStore } from '../stores/useAIStore';

export default function ApiSettings() {
  const ai = useAIStore();
  const [key, setKey] = useState('');
  const [show, setShow] = useState(false);
  const [test, setTest] = useState('');
  const status = { none: 'Not connected', validating: 'Checking…', connected: 'Connected', error: 'Error' }[ai.status];
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">API configuration</h1>
      <Card className="border-amber-300 bg-amber-50 text-amber-950 dark:bg-amber-950/30 dark:text-amber-100">
        <p className="flex items-center gap-2 font-semibold"><ShieldAlert className="h-5 w-5" />Read before connecting</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          <li>Personal AI is optional. Free mode works without a key.</li>
          <li>Your key stays in this tab’s memory only. It is never saved, exported or logged, and disappears when you close or reload the tab.</li>
          <li>A key used directly in a browser can be exposed by browser developer tools, extensions or malicious scripts. Use a key with low limits that you can revoke.</li>
          <li>Your typed messages, your level, native language, goal and recurring weak areas are sent to Groq (not your voice recordings). Voice recognition is done by your browser.</li>
        </ul>
        <label className="mt-3 flex items-start gap-2 text-sm"><input type="checkbox" checked={ai.consent} onChange={(e) => ai.setConsent(e.target.checked)} />I understand and agree to send my practice messages to Groq using my own key.</label>
      </Card>
      <Card className="space-y-3">
        <Field label="Groq API key" error={ai.status === 'error' ? ai.error ?? undefined : undefined}>
          <div className="flex gap-2">
            <input className={inputClass} type={show ? 'text' : 'password'} autoComplete="off" spellCheck={false} value={key} onChange={(e) => setKey(e.target.value)} placeholder="gsk_…" />
            <Button type="button" variant="secondary" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide key' : 'Show key'}>{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</Button>
          </div>
        </Field>
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={async () => { const ok = await ai.connect(key); if (ok) setKey(''); }} disabled={!key.trim() || ai.status === 'validating'}>Validate &amp; connect</Button>
          <span role="status" className="rounded-full bg-slate-200 px-3 py-1 text-xs dark:bg-white/10">Status: {status}</span>
        </div>
        {ai.status === 'connected' && (
          <>
            <Field label="Model"><select className={inputClass} value={ai.selectedModel} onChange={(e) => ai.selectModel(e.target.value)}>{ai.models.map((m) => <option key={m}>{m}</option>)}</select></Field>
            <p className="text-xs text-slate-500">The model list comes from your Groq account and may change over time. For the most natural conversations and reliable corrections, choose a larger model such as llama-3.3-70b-versatile; very small models often ignore the reply format.</p>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={async () => { setTest('Testing…'); setTest((await ai.testConnection()) ? 'Connection works.' : 'Test failed.'); }}>Test connection</Button>
              <Button variant="ghost" onClick={() => { ai.disconnect(); setKey(''); setTest(''); }}>Remove key</Button>
            </div>
            {test && <p role="status" className="text-sm">{test}</p>}
          </>
        )}
        <p className="text-xs text-slate-500">If validation fails with a network error, the browser may be blocking direct requests. A separate user-controlled proxy would then be needed (not included).</p>
      </Card>
    </div>
  );
}
