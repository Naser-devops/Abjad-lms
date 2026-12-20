export function readAuthoringDraft(key, fields) {
  if (!key) return null
  try {
    const draft = JSON.parse(localStorage.getItem(key))
    if (!draft || draft.savedAt < Date.now() - 7 * 86400000) return null
    const values = Object.fromEntries(Object.entries(draft.values).filter(([field, value]) =>
      fields.includes(field) && (['string', 'number'].includes(typeof value) ||
        (Array.isArray(value) && value.length <= 50 && value.every(item => typeof item === 'string')))))
    return { ...draft, values }
  } catch { return null }
}

export function clearAuthoringDraft(key) {
  if (!key) return
  try { localStorage.removeItem(key) } catch { /* The form is still usable. */ }
}
