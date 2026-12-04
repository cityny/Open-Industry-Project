# Cloud storage for the fork (Cloudflare R2 + D1)

This fork (cityny/Open-Industry-Project, branch `mejoras`) keeps its projects in the cloud on Cloudflare's free tier, so a
project can be saved from one computer and opened from another. This document is the record of what exists, why, and how to
rebuild or audit it. It is specific to the fork: the original project has no cloud save.

## Decisions

- **Why Cloudflare R2 + D1.** The simulator is already hosted on Cloudflare Pages (project `oip-cityny`), so one vendor and one
  account hold the site, the files and the history. R2 has no egress fees and D1 does not pause when idle. No card is needed
  beyond what the account already has (R2 was already enabled for another project).
- **Alternatives rejected.** Supabase (free projects pause after a week idle, 1 GB of files), GitHub as the store (100 MB file
  limit, binary history grows without bound, LFS free tier is 1 GB), Firebase (storage needs a paid plan), self-hosting on the VPS
  (memory).
- **One user for now.** Access is by a secret key held by the owner (see Security). Multi-user would need real sign-in.

## What exists (Cloudflare account `4bac85f8a4210120d8b32d3d1e696eeb`)

| Resource | Name | Purpose |
|---|---|---|
| R2 bucket | `oip-projects` | One `.oip` archive per saved version, and large model files named by their SHA-256 |
| D1 database | `oip-projects-db` (id `e57432fa-7718-4aca-b2a4-a7416be5f70b`) | Project list and version history |
| Pages project | `oip-cityny` | The site and, later, the Functions that front the two stores |

The ids above are identifiers, not secrets. Nothing secret is stored in this repository.

## D1 schema

```sql
CREATE TABLE projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  current_version INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE versions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id TEXT NOT NULL REFERENCES projects(id),
  version INTEGER NOT NULL,
  r2_key TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  sha256 TEXT NOT NULL,
  note TEXT,
  created_at TEXT NOT NULL,
  UNIQUE(project_id, version)
);
CREATE INDEX versions_by_project ON versions(project_id, version DESC);
```

Created from the D1 console on 2026-12-04. To rebuild: create the database, paste the statements above.

## How it works

- **Server:** `functions/api/cloud/[[path]].js`, a Pages Function. Routes under `/api/cloud/projects`: list, upload (PUT), download (GET, optional
  `?version=`), versions, and delete. Every call needs `Authorization: Bearer <CLOUD_SAVE_KEY>`; without it the answer is 401.
- **R2 keys:** `projects/<project id>/v<version>.oip`. A save writes the archive first, then the D1 rows that name it, so a failure leaves
  an unreferenced object, never a row that points at nothing. An upload identical to the current version is not stored again.
- **History:** the last 30 versions of each project are kept; older ones are deleted on each save to stay inside the free 10 GB.
- **Client:** `src/editor/cloud/`. `cloudApi.ts` talks to the API; `cloudSync.ts` saves after each change to the project
  (`store.onProjectPersisted`) once editing has paused for 20 seconds. The project is uploaded as a `.oip`, the same archive Export Project makes.
- **Panel:** File menu > Cloud Projects… (`components/CloudProjectsOverlay.tsx`). It holds the automatic
  save switch, a Save now button and the list of cloud projects, each to open or delete. Opening one is an import: it asks first, opens as a new
  local project and links it to the cloud project, so later saves go to the same cloud entry.
- **Delete:** moves the project to a trash for 30 days, then the next save purges it (archives and rows).
- **Not saved:** the built-in example, a shared room and a view-only link.
- **Conflicts:** none are detected. Two devices saving the same project overwrite each other's current version, but every earlier
  version is kept, so nothing is lost for 30 saves. Use one device at a time.
- **Local development:** the Functions run only on Pages, so `npm run dev` has no cloud save (the panel reports it as not set up).

## Security

**Current mode: open.** The Pages variable `CLOUD_AUTH=open` (set by the deploy workflow) lets anyone who can reach
`oip-cityny.pages.dev` list, save, open and delete projects, with no key. This was chosen on 2026-12-04 so the owner has nothing to type, until a sign-in exists.
What that risks: a stranger who finds the address can read the projects, overwrite them or fill the store. What limits it:

- calls must carry the header `x-oip-app: 1` and must not be cross-site, which stops other websites from calling it but not a script;
- at most 100 projects and 5 GB of archives in total, and 90 MB per archive (a full store answers 507);
- a project is never overwritten in place (every save is a new version, the last 30 kept);
- a delete goes to a trash for 30 days (`projects.deleted_at`); the archives stay and the project can be restored from the D1 console
  with `UPDATE projects SET deleted_at = NULL WHERE id = '...'`.

Treat project contents as readable by anyone with the address. Do not keep secrets in a project, and do not share the address.

**Key mode.** Without `CLOUD_AUTH=open`, every call needs `Authorization: Bearer <CLOUD_SAVE_KEY>` (a Pages secret) and the answer is 401 otherwise.
To go back: remove `CLOUD_AUTH` from the Pages variables and the deploy workflow step, and the browser side needs a key field again (git history has it).

**When a sign-in is added**, replace the `open` check in `functions/api/cloud/[[path]].js` with it, and delete the `CLOUD_AUTH` step.
Cloudflare Access is the no-code option (Zero Trust must be activated on the account first).

The bucket has no public access and no public URL: every read and write goes through the Function. API tokens used for deploys are scoped to the minimum
(Pages edit). If one is pasted anywhere it must be revoked and replaced.

## Backups and limits

- Free tier: R2 10 GB-month, D1 5 GB. Check usage in the dashboard (R2 > Metrics, D1 > Overview).
- D1 has Time Travel (point-in-time restore for 30 days). Export the database and the text parts of projects to a private GitHub
  repo weekly as a second copy.

## Status

- [x] R2 bucket `oip-projects` created (2026-12-04)
- [x] D1 database `oip-projects-db` created with the schema above (2026-12-04)
- [x] Both bound to the Pages project `oip-cityny` for production, as `OIP_BUCKET` (R2) and `OIP_DB` (D1) (2026-12-04). Preview deployments have no bindings yet.
- [x] Pages secret `CLOUD_SAVE_KEY` set by the owner (2026-12-04); unused while `CLOUD_AUTH=open`
- [x] Open mode with limits and a 30-day trash; `projects.deleted_at` added to D1 (`ALTER TABLE projects ADD COLUMN deleted_at TEXT`) (2026-12-04)
- [ ] Sign-in to replace open mode
- [x] Pages Function and the browser client with automatic save, and the Cloud Projects panel (2026-12-04)
- [ ] Weekly backup job
