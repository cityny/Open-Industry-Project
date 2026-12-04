import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { currentDocumentId } from '../project/documentStore'
import { importProjectFile } from '../project/importProjectFile'
import type { EditorController } from '../controller'
import type { EditorState, EditorStore } from '../store/store'
import {
  autoSaveOn,
  clearPendingOpen,
  cloudIdOf,
  CloudError,
  cloudKey,
  deleteCloudProject,
  fetchCloudProject,
  listCloudProjects,
  markPendingOpen,
  setAutoSave,
  setCloudKey,
  type CloudProject,
} from '../cloud/cloudApi'
import { getCloudStatus, saveToCloudNow, startCloudAutoSave, subscribeCloudStatus } from '../cloud/cloudSync'
import { CloseIcon, TrashIcon } from './toolbarIcons'
import { defineMessages, t } from '../../core/i18n'

const M = defineMessages('cloud', {
  title: 'Cloud projects',
  close: 'Close',
  intro: 'Your projects kept in your own cloud storage. Opening one loads it as a project here, and the one you have open now stays under Projects.',
  keyLabel: 'Access key',
  keyHint: 'The key set as CLOUD_SAVE_KEY on the site. It is kept in this browser only.',
  keySave: 'Use this key',
  keyForget: 'Forget the key',
  auto: 'Save this project to the cloud automatically',
  autoHint: 'A moment after you stop editing, the project is sent. Earlier versions are kept.',
  saveNow: 'Save now',
  refresh: 'Refresh',
  reading: 'Reading the cloud projects…',
  empty: 'No projects in the cloud yet. Turn on automatic saving, or save this one now.',
  openNamed: 'Open “{name}”',
  deleteNamed: 'Delete {name} from the cloud',
  confirmDelete: 'Delete “{name}” and all its saved versions from the cloud? This cannot be undone.',
  thisProject: 'open now',
  version: 'version {version}',
  statusOff: 'Automatic saving is off.',
  statusWaiting: 'Changes will be saved when you stop editing.',
  statusSaving: 'Saving to the cloud…',
  statusSaved: 'Saved to the cloud.',
  statusSavedAt: 'Saved to the cloud at {time}.',
  errorKey: 'The cloud rejected the key. Check it and try again.',
  errorOffline: 'The cloud could not be reached. Check the connection.',
  errorNotSet: 'This site has no cloud save set up.',
  errorOther: 'The cloud could not do that ({status}).',
  cannotSave: 'This project cannot be saved to the cloud: it is the example, a shared room or a view-only link.',
  openFailed: 'That project could not be opened.',
  justNow: 'just now',
  minutesAgo: { one: '{count} min ago', other: '{count} min ago' },
  hoursAgo: { one: '{count} h ago', other: '{count} h ago' },
  daysAgo: { one: '{count} day ago', other: '{count} days ago' },
})

function errorText(e: unknown): string {
  const status = e instanceof CloudError ? e.status : 0
  if (status === 401) return t(M.errorKey)
  if (status === 0) return t(M.errorOffline)
  if (status === 503 || status === 404) return t(M.errorNotSet)
  return t(M.errorOther, { status })
}

function sizeText(bytes: number | null): string {
  if (bytes === null) return ''
  // i18n-ok: units
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

function relativeTime(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime()
  if (!Number.isFinite(ms) || ms < 0) return ''
  const min = Math.floor(ms / 60000)
  if (min < 1) return t(M.justNow)
  if (min < 60) return t(M.minutesAgo, { count: min })
  const hours = Math.floor(min / 60)
  if (hours < 24) return t(M.hoursAgo, { count: hours })
  const days = Math.floor(hours / 24)
  return days < 7 ? t(M.daysAgo, { count: days }) : new Date(iso).toLocaleDateString()
}

/**
 * The projects kept in the cloud (cloud/cloudApi.ts): the access key, the automatic save switch, and the list to open
 * from or delete. Opening one is an import, so it asks first and reloads into it, like opening a file.
 */
export function CloudProjectsOverlay({ store, state, controller, onClose }: { store: EditorStore; state: EditorState; controller: EditorController | null; onClose: () => void }) {
  const [key, setKey] = useState<string | null>(cloudKey())
  const [draft, setDraft] = useState('')
  const [auto, setAuto] = useState(autoSaveOn())
  const [projects, setProjects] = useState<CloudProject[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const status = useSyncExternalStore(subscribeCloudStatus, getCloudStatus)
  const here = currentDocumentId()
  const hereCloudId = here === null ? null : cloudIdOf(here)
  const savable = !state.readOnly && !state.collab && !state.demoSession && here !== null

  const refresh = useCallback(() => {
    if (cloudKey() === null) return
    setError(null)
    listCloudProjects()
      .then(setProjects)
      .catch((e: unknown) => {
        setProjects([])
        setError(errorText(e))
      })
  }, [])
  useEffect(refresh, [refresh, key, status.at])

  const applyKey = (): void => {
    setCloudKey(draft)
    setKey(cloudKey())
    setDraft('')
  }
  const forgetKey = (): void => {
    setCloudKey(null)
    setAutoSave(false)
    setAuto(false)
    setKey(null)
    setProjects(null)
  }
  const toggleAuto = (on: boolean): void => {
    setAutoSave(on)
    setAuto(on)
    if (on) void saveToCloudNow(store)
  }
  const open = async (p: CloudProject): Promise<void> => {
    setBusy(true)
    setError(null)
    try {
      const bytes = await fetchCloudProject(p.id)
      markPendingOpen(p.id)
      await importProjectFile(store, controller, bytes, `${p.name}.oip`)
      // still here: the import was declined or failed, so the link it would have made is not wanted
      clearPendingOpen()
    } catch (e) {
      clearPendingOpen()
      setError(e instanceof CloudError ? errorText(e) : t(M.openFailed))
    } finally {
      setBusy(false)
    }
  }
  const remove = async (p: CloudProject): Promise<void> => {
    if (!confirm(t(M.confirmDelete, { name: p.name }))) return
    setBusy(true)
    try {
      await deleteCloudProject(p.id)
      refresh()
    } catch (e) {
      setError(errorText(e))
    } finally {
      setBusy(false)
    }
  }

  const statusLine =
    status.state === 'error'
      ? status.failure === 401
        ? t(M.errorKey)
        : status.failure === 0
          ? t(M.errorOffline)
          : t(M.errorOther, { status: status.failure ?? 0 })
      : status.state === 'saving'
        ? t(M.statusSaving)
        : status.state === 'waiting'
          ? t(M.statusWaiting)
          : status.state === 'saved' && status.at !== null
            ? t(M.statusSavedAt, { time: new Date(status.at).toLocaleTimeString() })
            : auto
              ? t(M.statusSaved)
              : t(M.statusOff)

  return (
    <div className="author-backdrop" data-cloud-overlay onPointerDown={onClose}>
      <div className="author-dialog projects-dialog" onPointerDown={(e) => e.stopPropagation()}>
        <div className="author-head">
          <h2>{t(M.title)}</h2>
          <button className="author-close" aria-label={t(M.close)} onClick={onClose}>
            <CloseIcon />
          </button>
        </div>
        <p className="author-intro">{t(M.intro)}</p>

        {key === null ? (
          <div className="projects-create" data-testid="cloud-key-form">
            <input
              className="projects-input"
              type="password"
              autoComplete="off"
              value={draft}
              placeholder={t(M.keyLabel)}
              aria-label={t(M.keyLabel)}
              title={t(M.keyHint)}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && draft.trim() !== '' && applyKey()}
            />
            <button className="projects-action projects-confirm" disabled={draft.trim() === ''} onClick={applyKey}>
              {t(M.keySave)}
            </button>
          </div>
        ) : (
          <>
            <div className="cloud-controls">
              <label className="cloud-auto" title={t(M.autoHint)}>
                <input type="checkbox" data-testid="cloud-auto" checked={auto} disabled={!savable} onChange={(e) => toggleAuto(e.target.checked)} />
                <span>{t(M.auto)}</span>
              </label>
              <button className="projects-action" data-testid="cloud-save-now" disabled={!savable || status.state === 'saving'} title={savable ? undefined : t(M.cannotSave)} onClick={() => void saveToCloudNow(store)}>
                {t(M.saveNow)}
              </button>
              <button className="projects-action" disabled={busy} onClick={refresh}>
                {t(M.refresh)}
              </button>
              <button className="projects-action" onClick={forgetKey}>
                {t(M.keyForget)}
              </button>
            </div>
            <p className="cloud-status" data-testid="cloud-status" data-state={status.state}>
              {statusLine}
            </p>
          </>
        )}

        {error !== null && <p className="projects-error">{error}</p>}

        {key !== null && (
          <div className="projects-list" data-testid="cloud-list">
            {projects === null && <p className="projects-empty">{t(M.reading)}</p>}
            {projects !== null && projects.length === 0 && error === null && <p className="projects-empty">{t(M.empty)}</p>}
            {(projects ?? []).map((p) => (
              <div className="projects-row" key={p.id} data-current={p.id === hereCloudId} data-cloud-id={p.id}>
                <button className="projects-name" disabled={busy} title={t(M.openNamed, { name: p.name })} onClick={() => void open(p)}>
                  <span className="projects-label">{p.name}</span>
                  <span className="projects-when">{p.id === hereCloudId ? t(M.thisProject) : relativeTime(p.updatedAt)}</span>
                  <span className="projects-path">
                    {t(M.version, { version: p.version })} · {sizeText(p.size)}
                  </span>
                </button>
                <div className="projects-actions">
                  <button className="projects-action" aria-label={t(M.deleteNamed, { name: p.name })} title={t(M.deleteNamed, { name: p.name })} disabled={busy} onClick={() => void remove(p)}>
                    <TrashIcon size="1em" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

/** Mounted once by the app: keeps the cloud save running after each change, and shows the panel while it is open. */
export function CloudHost({ store, state, controller, open, onClose }: { store: EditorStore; state: EditorState; controller: EditorController | null; open: boolean; onClose: () => void }) {
  useEffect(() => startCloudAutoSave(store), [store])
  return open ? <CloudProjectsOverlay store={store} state={state} controller={controller} onClose={onClose} /> : null
}
