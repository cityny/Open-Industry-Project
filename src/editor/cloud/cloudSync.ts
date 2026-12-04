// Automatic cloud save of the open project. It rides the store's own persistence (onProjectPersisted fires after every
// real change to the project document, not on a hover or a selection), waits for the editing to pause, and uploads the
// project as a .oip. The server keeps the last versions, so a save never overwrites history.

import { currentDocumentId } from '../project/documentStore'
import { projectOipBytes } from '../project/projectFile'
import type { EditorStore } from '../store/store'
import { adoptPendingOpen, autoSaveOn, cloudIdOf, CloudError, cloudKey, saveCloudProject } from './cloudApi'

/** How long editing must pause before the project is sent. */
const QUIET_MS = 20_000

export type CloudState = 'off' | 'waiting' | 'saving' | 'saved' | 'error'
export interface CloudStatus {
  state: CloudState
  /** when the last save finished */
  at: number | null
  /** the HTTP status of the last failure (0: no connection), when state is 'error' */
  failure: number | null
}

let status: CloudStatus = { state: 'off', at: null, failure: null }
const listeners = new Set<() => void>()
let inFlight = false
let again = false
let timer: ReturnType<typeof setTimeout> | null = null

function set(next: Partial<CloudStatus>): void {
  status = { ...status, ...next }
  for (const cb of listeners) cb()
}

export const getCloudStatus = (): CloudStatus => status
export function subscribeCloudStatus(cb: () => void): () => void {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

/** A project that is not the person's own work to keep: a room, a view-only link, the untouched example. */
function notSavable(store: EditorStore): boolean {
  const s = store.getState()
  return s.readOnly || s.collab || s.demoSession
}

/** Upload the open project now. Resolves false when there was nothing to send (no key, not a project of one's own). */
export async function saveToCloudNow(store: EditorStore, note?: string): Promise<boolean> {
  const doc = currentDocumentId()
  if (cloudKey() === null || doc === null || notSavable(store)) return false
  if (inFlight) {
    again = true
    return true
  }
  inFlight = true
  set({ state: 'saving' })
  try {
    const { bytes, project } = await projectOipBytes(store)
    await saveCloudProject(cloudIdOf(doc), project.name ?? 'Project', bytes, note)
    set({ state: 'saved', at: Date.now(), failure: null })
    return true
  } catch (e) {
    set({ state: 'error', failure: e instanceof CloudError ? e.status : 0 })
    return true
  } finally {
    inFlight = false
    if (again) {
      again = false
      schedule(store)
    }
  }
}

function schedule(store: EditorStore): void {
  if (!autoSaveOn() || notSavable(store)) return
  if (timer !== null) clearTimeout(timer)
  if (status.state !== 'saving') set({ state: 'waiting' })
  timer = setTimeout(() => {
    timer = null
    void saveToCloudNow(store)
  }, QUIET_MS)
}

/** Start saving to the cloud after each change, if the person turned it on. Returns what stops it. */
export function startCloudAutoSave(store: EditorStore): () => void {
  const doc = currentDocumentId()
  if (doc !== null) adoptPendingOpen(doc)
  set({ state: autoSaveOn() ? 'saved' : 'off' })
  const off = store.onProjectPersisted(() => schedule(store))
  return () => {
    off()
    if (timer !== null) clearTimeout(timer)
    timer = null
  }
}
