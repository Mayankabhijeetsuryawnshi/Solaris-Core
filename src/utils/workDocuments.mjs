export function selectMode(value) {
  return value === 'professional' || value === 'monochrome' ? 'monochrome' : 'galaxy';
}

export function readDraft(raw) {
  try {
    const draft = JSON.parse(raw);
    if (typeof draft?.title === 'string' && typeof draft?.body === 'string') {
      return { title: draft.title, body: draft.body };
    }
  } catch { /* A damaged draft should not prevent opening the editor. */ }
  return { title: '', body: '' };
}

export function stored(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
