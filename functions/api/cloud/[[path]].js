// Cloud save for the fork: the projects of this site's owner, kept in R2 (the archives) and D1 (the list and history).
// Bindings (Pages > Settings > Bindings): OIP_BUCKET (R2) and OIP_DB (D1).
//
// Access has two modes. With the variable CLOUD_AUTH set to "open", anyone who can reach the site can use it, with the limits
// below as the only guard: this is for one owner before a sign-in exists, and docs/cloud-storage.md says what it risks. Without
// it, every call needs "Authorization: Bearer <CLOUD_SAVE_KEY>" and the answer is 401 otherwise. A sign-in replaces both.
// docs/cloud-storage.md describes the layout, the limits and how to rebuild it.

/** The largest archive accepted. A Pages Function takes bodies up to 100 MB, so this stays under it. */
const MAX_BYTES = 90 * 1024 * 1024
/** Versions kept per project. The oldest go on every save, so the free 10 GB of R2 is not outgrown by history. */
const KEEP_VERSIONS = 30
/** Open mode only: how many projects and how many bytes of archives the store accepts, so a stranger cannot fill the free tier. */
const MAX_PROJECTS = 100
const MAX_TOTAL_BYTES = 5 * 1024 * 1024 * 1024
/** A deleted project waits this long before its archives go, so a delete can be undone from the database. */
const TRASH_DAYS = 30
const ID = /^[A-Za-z0-9_-]{6,80}$/

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })

async function digest(data) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', data))
}

const hex = (bytes) => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')

/** Constant-time comparison: both sides are hashed first, so a wrong key's length is not revealed either. */
async function authorized(request, key) {
  const given = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
  const enc = new TextEncoder()
  const [a, b] = await Promise.all([digest(enc.encode(given)), digest(enc.encode(key))])
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i]
  return diff === 0
}

export async function onRequest({ request, env, params }) {
  const open = env.CLOUD_AUTH === 'open'
  if (!env.OIP_BUCKET || !env.OIP_DB || (!open && !env.CLOUD_SAVE_KEY)) return json({ error: 'not configured' }, 503)
  if (open) {
    // a speed bump, not a lock: a page of another site cannot make this call, a script outside a browser still can
    if (request.headers.get('x-oip-app') !== '1' || request.headers.get('sec-fetch-site') === 'cross-site') return json({ error: 'forbidden' }, 403)
  } else if (!(await authorized(request, env.CLOUD_SAVE_KEY))) return json({ error: 'unauthorized' }, 401)
  const parts = Array.isArray(params.path) ? params.path : params.path ? [params.path] : []
  if (parts[0] !== 'projects') return json({ error: 'not found' }, 404)
  const id = parts[1]
  if (id !== undefined && !ID.test(id)) return json({ error: 'bad project id' }, 400)
  const url = new URL(request.url)
  const method = request.method

  if (id === undefined) {
    if (method !== 'GET') return json({ error: 'method not allowed' }, 405)
    const { results } = await env.OIP_DB.prepare(
      'SELECT p.id, p.name, p.current_version AS version, p.updated_at AS updatedAt, v.size_bytes AS size ' +
        'FROM projects p LEFT JOIN versions v ON v.project_id = p.id AND v.version = p.current_version WHERE p.deleted_at IS NULL ORDER BY p.updated_at DESC',
    ).all()
    return json({ projects: results })
  }

  if (parts[2] === 'versions') {
    if (method !== 'GET') return json({ error: 'method not allowed' }, 405)
    const { results } = await env.OIP_DB.prepare(
      'SELECT version, size_bytes AS size, sha256, note, created_at AS createdAt FROM versions WHERE project_id = ? ORDER BY version DESC',
    )
      .bind(id)
      .all()
    return json({ versions: results })
  }

  if (method === 'GET') {
    const want = url.searchParams.get('version')
    const row = await env.OIP_DB.prepare(
      'SELECT p.name, v.r2_key FROM projects p JOIN versions v ON v.project_id = p.id AND v.version = ' +
        (want === null ? 'p.current_version' : '?') +
        ' WHERE p.id = ? AND p.deleted_at IS NULL',
    )
      .bind(...(want === null ? [id] : [Number(want), id]))
      .first()
    if (!row) return json({ error: 'not found' }, 404)
    const object = await env.OIP_BUCKET.get(row.r2_key)
    if (!object) return json({ error: 'archive missing' }, 404)
    return new Response(object.body, {
      headers: { 'content-type': 'application/zip', 'cache-control': 'no-store', 'x-oip-name': encodeURIComponent(row.name) },
    })
  }

  if (method === 'PUT') {
    const declared = Number(request.headers.get('content-length') ?? '0')
    if (declared > MAX_BYTES) return json({ error: 'too large' }, 413)
    const body = await request.arrayBuffer()
    if (body.byteLength === 0 || body.byteLength > MAX_BYTES) return json({ error: body.byteLength === 0 ? 'empty' : 'too large' }, body.byteLength === 0 ? 400 : 413)
    const sha = hex(await digest(body))
    const name = decodeURIComponent(request.headers.get('x-oip-name') ?? '').slice(0, 200) || 'Project'
    const note = decodeURIComponent(request.headers.get('x-oip-note') ?? '').slice(0, 500) || null
    const now = new Date().toISOString()
    const current = await env.OIP_DB.prepare(
      'SELECT p.current_version AS version, v.sha256 FROM projects p LEFT JOIN versions v ON v.project_id = p.id AND v.version = p.current_version WHERE p.id = ?',
    )
      .bind(id)
      .first()
    if (current && current.sha256 === sha) {
      await env.OIP_DB.prepare('UPDATE projects SET name = ?, updated_at = ? WHERE id = ?').bind(name, now, id).run()
      return json({ unchanged: true, version: current.version, sha256: sha })
    }
    if (open) {
      const totals = await env.OIP_DB.prepare('SELECT (SELECT COUNT(*) FROM projects WHERE deleted_at IS NULL) AS projects, (SELECT COALESCE(SUM(size_bytes), 0) FROM versions) AS bytes').first()
      if ((!current && totals.projects >= MAX_PROJECTS) || totals.bytes + body.byteLength > MAX_TOTAL_BYTES) return json({ error: 'storage limit reached' }, 507)
    }
    const version = (current?.version ?? 0) + 1
    const key = `projects/${id}/v${version}.oip`
    // the archive first, then the rows that name it: a failure between them leaves an unreferenced object, never a row that points at nothing
    await env.OIP_BUCKET.put(key, body, { httpMetadata: { contentType: 'application/zip' } })
    try {
      await env.OIP_DB.batch([
        env.OIP_DB.prepare(
          'INSERT INTO projects (id, name, current_version, created_at, updated_at) VALUES (?, ?, ?, ?, ?) ' +
            'ON CONFLICT(id) DO UPDATE SET name = excluded.name, current_version = excluded.current_version, updated_at = excluded.updated_at, deleted_at = NULL',
        ).bind(id, name, version, now, now),
        env.OIP_DB.prepare('INSERT INTO versions (project_id, version, r2_key, size_bytes, sha256, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(
          id,
          version,
          key,
          body.byteLength,
          sha,
          note,
          now,
        ),
      ])
    } catch (e) {
      await env.OIP_BUCKET.delete(key)
      return json({ error: 'database write failed' }, 500)
    }
    const old = await env.OIP_DB.prepare('SELECT r2_key FROM versions WHERE project_id = ? AND version <= ?')
      .bind(id, version - KEEP_VERSIONS)
      .all()
    if (old.results.length > 0) {
      await env.OIP_BUCKET.delete(old.results.map((r) => r.r2_key))
      await env.OIP_DB.prepare('DELETE FROM versions WHERE project_id = ? AND version <= ?').bind(id, version - KEEP_VERSIONS).run()
    }
    await purgeTrash(env, now)
    return json({ version, sha256: sha, size: body.byteLength })
  }

  if (method === 'DELETE') {
    // moved to the trash: the archives stay until TRASH_DAYS have passed (purgeTrash), so a delete can be undone from the database
    await env.OIP_DB.prepare('UPDATE projects SET deleted_at = ? WHERE id = ?').bind(new Date().toISOString(), id).run()
    return json({ deleted: true })
  }

  return json({ error: 'method not allowed' }, 405)
}

/** Remove the archives and rows of projects that have been in the trash for TRASH_DAYS. */
async function purgeTrash(env, now) {
  const cutoff = new Date(new Date(now).getTime() - TRASH_DAYS * 86400000).toISOString()
  const gone = await env.OIP_DB.prepare('SELECT id FROM projects WHERE deleted_at IS NOT NULL AND deleted_at < ?').bind(cutoff).all()
  for (const { id } of gone.results) {
    const keys = await env.OIP_DB.prepare('SELECT r2_key FROM versions WHERE project_id = ?').bind(id).all()
    if (keys.results.length > 0) await env.OIP_BUCKET.delete(keys.results.map((r) => r.r2_key))
    await env.OIP_DB.batch([env.OIP_DB.prepare('DELETE FROM versions WHERE project_id = ?').bind(id), env.OIP_DB.prepare('DELETE FROM projects WHERE id = ?').bind(id)])
  }
}
