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

## Planned layout

- R2 keys: `projects/<project id>/v<version>.oip` for saved versions, `blobs/<sha256>` for large model files shared between
  versions.
- Saving writes the archive to R2 first, then the `versions` row, then bumps `projects.current_version`. A failed write leaves
  an unreferenced object, never a row that points at nothing.
- Conflicts: the app's folder-sync engine (docs/projects.md, "The folder is the project") compares each file against a baseline.
  The cloud becomes a third host for that engine. Two devices that changed the same file get the same conflict choice as a folder.

## Security

- The bucket has no public access and no public URL. Every read and write goes through a Pages Function that checks a secret key.
- The key is a Pages secret (`CLOUD_SAVE_KEY`), never committed and never in the build. The browser stores it only on the owner's
  devices.
- API tokens used for deploys are scoped to the minimum (Pages edit). If one is pasted anywhere it must be revoked and replaced.

## Backups and limits

- Free tier: R2 10 GB-month, D1 5 GB. Check usage in the dashboard (R2 > Metrics, D1 > Overview).
- D1 has Time Travel (point-in-time restore for 30 days). Export the database and the text parts of projects to a private GitHub
  repo weekly as a second copy.

## Status

- [x] R2 bucket `oip-projects` created (2026-12-04)
- [x] D1 database `oip-projects-db` created with the schema above (2026-12-04)
- [x] Both bound to the Pages project `oip-cityny` for production, as `OIP_BUCKET` (R2) and `OIP_DB` (D1) (2026-12-04). Preview deployments have no bindings yet.
- [ ] Pages secret `CLOUD_SAVE_KEY`, set by the owner in the dashboard (Settings > Variables and secrets)
- [ ] Pages Functions: list, save and open a project, checked by `CLOUD_SAVE_KEY`
- [ ] Cloud host for the folder-sync engine, and a Save to cloud / Open from cloud entry in the project menu
- [ ] Weekly backup job
