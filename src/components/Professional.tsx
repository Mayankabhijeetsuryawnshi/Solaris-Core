import {useEffect, useRef, useState} from 'react';
import {Download, FileText} from 'lucide-react';
import {readDraft, stored} from '../utils/workDocuments.mjs';

const draftKey = 'solaris.work.draft.v1';

export default function Professional() {
  const [draft, setDraft] = useState(() => readDraft(stored(draftKey)));
  const [saved, setSaved] = useState(true);
  const [task, setTask] = useState('summary');
  const resultTitle = task === 'actions' ? 'Action items' : task === 'email' ? 'Email draft' : 'Summary';
  const [summary, setSummary] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const current = useRef<AbortController | null>(null);
  useEffect(() => () => current.current?.abort(), []);
  useEffect(() => {
    try {
      localStorage.setItem(draftKey, JSON.stringify(draft));
      setSaved(true);
    } catch { setSaved(false); }
  }, [draft]);

  function edit(field: 'title' | 'body', value: string) {
    current.current?.abort();
    setBusy(false);
    setError('');
    setSummary('');
    setDraft(previous => ({...previous, [field]: value}));
  }

  async function summarize() {
    current.current?.abort();
    const controller = new AbortController();
    current.current = controller;
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/summarize-document', {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({content: draft.body, fileName: draft.title, task}),
        signal: controller.signal
      });
      if (!response.ok) throw new Error('Summary unavailable');
      const result = await response.json();
      if (typeof result.summary !== 'string' || !result.summary.trim()) throw new Error('Empty response');
      if (!controller.signal.aborted) setSummary(result.summary);
    } catch {
      if (!controller.signal.aborted) setError('Writing assistant unavailable. Check the server connection and Gemini configuration.');
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  function exportDraft() {
    const url = URL.createObjectURL(new Blob([draft.title, '\n\n', draft.body], {type:'text/plain;charset=utf-8'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = (draft.title.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'Document') + '.txt';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <main className="work-page">
    <div className="work-content">
      <header className="work-heading"><div><p>Workspace</p><h1>Document editor</h1></div>
        <button onClick={exportDraft} disabled={!draft.body && !draft.title}><Download size={16}/> Export text</button>
      </header>
      <section className="work-sheet" aria-label="Document">
        <div className="work-meta"><FileText size={16}/> Draft <span role="status">{saved ? 'Saved on this device' : 'Storage unavailable · export to keep your draft'}</span></div>
        <label htmlFor="work-title">Title</label>
        <input id="work-title" maxLength={160} value={draft.title} placeholder="Untitled document" onChange={e => edit('title', e.target.value)}/>
        <label htmlFor="work-body">Document text</label>
        <textarea id="work-body" maxLength={100000} value={draft.body} placeholder="Write or paste your notes…" onChange={e => edit('body', e.target.value)}/>
        <label htmlFor="work-task">Writing task</label>
        <select id="work-task" value={task} disabled={busy} onChange={e => {setTask(e.target.value); setSummary(''); setError('');}}>
          <option value="summary">Summarize document</option><option value="actions">Extract action items</option><option value="email">Draft a business email</option>
        </select>
        <footer><span>{draft.body.trim() ? draft.body.trim().split(/\s+/).length : 0} words</span>
          <button disabled={busy || !draft.body.trim()} onClick={summarize}>{busy ? 'Working…' : 'Run with Gemini'}</button></footer>
      </section>
      {error && <p className="work-error" role="alert">{error}</p>}
      {summary && <section className="work-result" aria-live="polite"><h2>{resultTitle}</h2><p>{summary}</p></section>}
    </div>
  </main>;
}
