import { useEffect, useRef, useState } from 'react'
import { useBlocker } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import api, { getCsrfCookie } from '../../api/axios'
import ConfirmDialog from '../feedback/ConfirmDialog'
import Button from '../common/Button'
import { clearAuthoringDraft, readAuthoringDraft } from './authoringDraftStorage'

export default function AuthoringDraft({ form, draftKey, fields, dirty, saved }) {
  const { t } = useTranslation()
  const [offer, setOffer] = useState(() => readAuthoringDraft(draftKey, fields))
  const lastStored = useRef(offer?.savedAt)
  const [lastSynced, setLastSynced] = useState('')
  const [conflict, setConflict] = useState(false)
  const remote = useRef(null)
  const blocker = useBlocker(({ currentLocation, nextLocation }) =>
    dirty && !saved.current && currentLocation.pathname !== nextLocation.pathname)
  const { subscribe, reset, getValues } = form

  useEffect(() => {
    if (!draftKey) return
    const scope = draftKey.split(':').slice(3).join(':').replaceAll('/', ':')
    const url = '/api/instructor/drafts/' + encodeURIComponent(scope)
    const controller = new AbortController()
    let timer
    let revision = null
    let queue = Promise.resolve()
    let pending
    let paused = false

    async function loadDraft() {
      const response = await api.get(url, { signal: controller.signal })
      const draft = response.data.data
      revision = draft.version
      return draft.values ? {
        values: Object.fromEntries(Object.entries(draft.values).filter(([key]) => fields.includes(key))),
        savedAt: Date.parse(draft.updated_at),
      } : null
    }

    remote.current = async () => {
      const draft = await loadDraft()
      paused = false
      return draft
    }
    const initial = loadDraft().then(draft => {
      if (controller.signal.aborted || !draft) return
      const local = readAuthoringDraft(draftKey, fields)
      if (!local || draft.savedAt > local.savedAt) {
        paused = !!pending
        setOffer(draft)
      }
    }).catch(() => {})

    function sync(values) {
      queue = queue.then(async () => {
        await initial
        if (revision === null || paused || (saved.current && values !== null)) return
        try {
          await getCsrfCookie()
          const response = await api.put(url, { version: revision, values })
          revision = response.data.data.version
          if (values && !controller.signal.aborted) setLastSynced(new Date().toISOString())
        } catch (error) {
          if (error.response?.status !== 409) return
          paused = true
          if (!controller.signal.aborted) setConflict(true)
        }
      })
    }

    const unsubscribe = subscribe({
      formState: { values: true },
      callback: ({ values }) => {
        if (saved.current) return
        const latest = readAuthoringDraft(draftKey, fields)
        if (latest && latest.savedAt !== lastStored.current) { setConflict(true); return }
        const draft = Object.fromEntries(fields.map(field => [field, values[field] ?? '']))
        try {
          const savedAt = Math.max(Date.now(), (lastStored.current ?? 0) + 1)
          localStorage.setItem(draftKey, JSON.stringify({ values: draft, savedAt }))
          lastStored.current = savedAt
        } catch { /* Online synchronization is independent of browser storage. */ }
        pending = draft
        clearTimeout(timer)
        timer = setTimeout(() => { sync(pending); pending = null }, 850)
      },
    })

    function finish() {
      unsubscribe()
      clearTimeout(timer)
      if (saved.current) {
        if (readAuthoringDraft(draftKey, fields)?.savedAt === lastStored.current) clearAuthoringDraft(draftKey)
        sync(null)
      } else if (pending) sync(pending)
      controller.abort()
    }
    return finish
  }, [draftKey, fields, saved, subscribe])

  useEffect(() => {
    function warn(event) {
      if (!dirty || saved.current) return
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty, saved])

  async function restore() {
    const local = readAuthoringDraft(draftKey, fields)
    let draft = offer
    if (conflict) {
      try { draft = await remote.current?.() ?? local } catch { draft = local }
    } else if (local && (!draft || local.savedAt > draft.savedAt)) {
      draft = local
    }
    if (draft) {
      lastStored.current = local?.savedAt
      reset({ ...getValues(), ...draft.values }, { keepDefaultValues: true })
    }
    setOffer(null)
    setConflict(false)
  }

  return <>
    {lastSynced && <p role="status" className="text-sm text-muted">{t('ux.draftSynced', {
      time: new Intl.DateTimeFormat(document.documentElement.lang, { timeStyle: 'short' }).format(new Date(lastSynced)),
    })}</p>}
    {(offer || conflict) && <div className="flex flex-wrap items-center gap-3 rounded-md bg-surface-hover p-3">
      <span role="status">{t(conflict ? 'ux.draftConflict' : 'ux.draftAvailable')}</span>
      <Button variant="outline" onClick={restore}>{t('ux.restoreDraft')}</Button>
    </div>}
    <ConfirmDialog open={blocker.state === 'blocked'} title={t('ux.unsavedTitle')}
      onClose={blocker.reset} confirmLabel={t('ux.leave')} onConfirm={blocker.proceed}>
      <p>{t('ux.unsavedBody')}</p>
    </ConfirmDialog>
  </>
}
