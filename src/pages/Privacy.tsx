import { useRef, useState } from 'react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { StudentMemoryService } from '../services/memory/StudentMemoryService';
import { useStudentStore } from '../stores/useStudentStore';
import { useAIStore } from '../stores/useAIStore';

export default function Privacy() {
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');
  const [confirm, setConfirm] = useState(false);

  async function exportData() {
    try {
      const data = await StudentMemoryService.exportProgress();
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      const a = document.createElement('a'); a.href = url; a.download = 'linguamate-progress.json'; a.click(); URL.revokeObjectURL(url);
      setMsg('Exported. The file does not contain any API key.');
    } catch { setMsg('Export failed (storage unavailable).'); }
  }
  async function importData(f: File) {
    try { await StudentMemoryService.importProgress(JSON.parse(await f.text())); await useStudentStore.getState().load(); setMsg('Imported.'); }
    catch { setMsg('That file is not a valid LinguaMate export.'); }
  }
  async function wipe() {
    try {
      await StudentMemoryService.deleteAllData();
      localStorage.removeItem('linguamate-display-settings');
      useAIStore.getState().disconnect(); useStudentStore.getState().reset();
      setConfirm(false); setMsg('All data deleted from this device.');
    } catch { setMsg('Deletion failed.'); }
  }
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Privacy &amp; data</h1>
      <Card className="space-y-2 text-sm">
        <h2 className="font-semibold">What is stored and where</h2>
        <p>Your profile, progress, mistakes and saved words are stored only in this browser (IndexedDB). Display preferences use localStorage. There is no LinguaMate server or account.</p>
        <h2 className="pt-2 font-semibold">External services</h2>
        <p>Voice input uses your browser’s speech recognition, which in many browsers (e.g. Chrome) sends audio to the browser vendor’s servers, and may not work offline. Personal AI mode (optional) sends your typed messages and minimal learning context to Groq with your own key. Voice recordings are never sent to Groq.</p>
      </Card>
      <Card className="space-y-3">
        <h2 className="font-semibold">Your data</h2>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => void exportData()}>Export progress</Button>
          <Button variant="secondary" onClick={() => file.current?.click()}>Import progress</Button>
          <input ref={file} type="file" accept="application/json" hidden aria-label="Import file" onChange={(e) => e.target.files?.[0] && void importData(e.target.files[0])} />
        </div>
        {!confirm ? <Button variant="ghost" onClick={() => setConfirm(true)}>Delete all my data…</Button> : (
          <div role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-900"><p>This permanently deletes your profile, progress and saved words from this device.</p>
            <div className="mt-2 flex gap-2"><Button onClick={() => void wipe()}>Yes, delete everything</Button><Button variant="secondary" onClick={() => setConfirm(false)}>Cancel</Button></div></div>
        )}
        {msg && <p role="status" className="text-sm">{msg}</p>}
      </Card>
    </div>
  );
}
