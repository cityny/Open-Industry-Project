// The browser's side of the fork's cloud save (functions/api/cloud, docs/cloud-storage.md). The key the owner set as the
// Pages secret CLOUD_SAVE_KEY is kept in this browser only, and sent with every call.

const KEY = 'oip-cloud/key'
const AUTO = 'oip-cloud/auto'
const LINKS = 'oip-cloud/links'
const PENDING = 'oip-cloud/pending-open'
const BASE = '/api/cloud/projects'

export interface CloudProject {
  id: string
  name: string
  version: number
  /** ISO time of the last save */
  updatedAt: string
  /** bytes of the current version */
  size: number | null
}

/** A call that did not succeed: `status` 401 is a wrong key, 503 a site with no cloud save set up, 0 no connection. */
export class CloudError extends Error {
  constructor(readonly status: number) {
    super(`cloud save: ${status}`)
  }
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    /* blocked storage: the setting stays off */
  }
}

export const cloudKey = (): string | null => read(KEY)
export const setCloudKey = (key: string | null): void => write(KEY, key && key.trim() !== '' ? key.trim() : null)
export const autoSaveOn = (): boolean => read(AUTO) === '1' && cloudKey() !== null
export const setAutoSave = (on: boolean): void => write(AUTO, on ? '1' : null)

/** Which cloud project a local document is kept as: its own id, unless it was opened from the cloud (adoptPendingOpen). */
export function cloudIdOf(docId: string): string {
  try {
    const links = JSON.parse(read(LINKS) ?? '{}') as Record<string, string>
    return links[docId] ?? docId
  } catch {
    return docId
  }
}

function link(docId: string, cloudId: string): void {
  let links: Record<string, string> = {}
  try {
    links = JSON.parse(read(LINKS) ?? '{}') as Record<string, string>
  } catch {
    /* start again */
  }
  links[docId] = cloudId
  write(LINKS, JSON.stringify(links))
}

/** A project opened from the cloud arrives as a new local document after a reload: this remembers which cloud project it is. */
export const markPendingOpen = (cloudId: string): void => write(PENDING, cloudId)
export const clearPendingOpen = (): void => write(PENDING, null)
export function adoptPendingOpen(docId: string): void {
  const pending = read(PENDING)
  if (pending === null) return
  link(docId, pending)
  write(PENDING, null)
}

async function call(path: string, init: RequestInit = {}): Promise<Response> {
  const key = cloudKey()
  if (key === null) throw new CloudError(401)
  let res: Response
  try {
    res = await fetch(`${BASE}${path}`, { ...init, headers: { ...(init.headers as Record<string, string> | undefined), authorization: `Bearer ${key}` } })
  } catch {
    throw new CloudError(0)
  }
  if (!res.ok) throw new CloudError(res.status)
  return res
}

export async function listCloudProjects(): Promise<CloudProject[]> {
  const body = (await (await call('')).json()) as { projects: CloudProject[] }
  return body.projects
}

export async function saveCloudProject(id: string, name: string, bytes: Uint8Array, note?: string): Promise<{ version: number; unchanged: boolean }> {
  const headers: Record<string, string> = { 'content-type': 'application/zip', 'x-oip-name': encodeURIComponent(name) }
  if (note) headers['x-oip-note'] = encodeURIComponent(note)
  const body = (await (await call(`/${encodeURIComponent(id)}`, { method: 'PUT', headers, body: bytes as BodyInit })).json()) as { version: number; unchanged?: boolean }
  return { version: body.version, unchanged: body.unchanged === true }
}

export async function fetchCloudProject(id: string): Promise<Uint8Array> {
  return new Uint8Array(await (await call(`/${encodeURIComponent(id)}`)).arrayBuffer())
}

export async function deleteCloudProject(id: string): Promise<void> {
  await call(`/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
