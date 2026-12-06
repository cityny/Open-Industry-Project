// Building from the walk (docs/fork-design.md): the held part follows the crosshair as a staged preview, E or a
// click places it, and the other build keys remove, take, turn, undo and redo. It reuses the placement session
// (./placement.ts) with the viewport centre standing in for the cursor, and every edit goes through the store's
// own commit, so each placement is one undo step. Pilot mode is the only mode this runs in.

import { getPackage } from '../../core/parts/partRegistry'
import type { SceneJSON } from '../../core/types'
import { defineMessages, t } from '../../core/i18n'
import { beginPlacingSession, computePlacing, endPlacingSession, placePart } from './placement'
import type { PlacementDeps } from './placement'
import type { EditorController } from '../controller'

const M = defineMessages('pilotBuild', {
  buildOn: 'Build mode on',
  buildOff: 'Build mode off',
  placed: 'Placed {name}',
  removed: 'Removed {name}',
  nothingToRemove: 'Nothing to remove there',
  nothingToTake: 'Nothing to take there',
  taken: 'Holding {name}',
  undone: 'Undone',
  redone: 'Redone',
  nothingToUndo: 'Nothing to undo',
  nothingToRedo: 'Nothing to redo',
  readOnly: 'This project is view-only',
})

/** what building reads and drives: the placement session and its helpers, plus the viewport it aims through */
export type PilotBuildDeps = PlacementDeps & Pick<EditorController, 'placement' | 'container'>

const QUARTER_TURN = Math.PI / 2

function holding(ec: PilotBuildDeps): string | null {
  const s = ec.store.getState()
  const ok = s.mode === 'pilot' && s.pilotBuild && s.pilotPackageId !== null && !s.pilotInventory && !ec.readOnly
  return ok ? s.pilotPackageId : null
}

/** End the preview session, putting the scene back as it was before the staged part. Safe to call at any time. */
export function stopPilotBuild(ec: PilotBuildDeps): void {
  if (ec.placement.session) endPlacingSession(ec.placement, ec)
}

/** Once per frame: keep the held part's preview under the crosshair. */
export function pilotBuildTick(ec: PilotBuildDeps): void {
  const id = holding(ec)
  const pl = ec.placement
  if (id === null || !getPackage(id)) {
    if (ec.store.getState().mode === 'pilot') stopPilotBuild(ec)
    return
  }
  if (!pl.session || pl.pendingPackageId !== id) {
    stopPilotBuild(ec)
    pl.pendingPackageId = id
    beginPlacingSession(pl, ec, 'part')
  }
  const session = pl.session
  if (!session) return
  const r = ec.container.getBoundingClientRect()
  const preview = computePlacing(pl, ec, 'part', r.left + r.width / 2, r.top + r.height / 2, false)
  pl.preview = preview
  if (preview) {
    const staged = session.staged?.parts[session.staged.parts.length - 1]
    const p = preview.part
    const same =
      staged !== undefined &&
      staged.id === p.id &&
      staged.rotationY === p.rotationY &&
      staged.position[0] === p.position[0] &&
      staged.position[1] === p.position[1] &&
      staged.position[2] === p.position[2]
    if (!same) {
      const next: SceneJSON = { ...session.base, parts: [...session.base.parts, p] }
      session.staged = next
      ec.store.setTransient(next)
    }
  } else if (session.staged) {
    const wasStaged = ec.store.getState().scene === session.staged
    session.staged = null
    if (wasStaged) ec.store.setTransient(session.base)
  }
}

/** E or a click while holding a part: place it. False when nothing is held, so the walk's own Use runs. */
export function pilotBuildInteract(ec: PilotBuildDeps): boolean {
  if (holding(ec) === null) return false
  const preview = ec.placement.preview
  if (!preview || !ec.placement.session) return true
  const name = getPackage(preview.part.type === 'part' ? preview.part.packageId : '')?.name ?? ''
  placePart(ec.placement, ec, 'part', preview)
  ec.store.select(null)
  ec.store.flashViewportHint(t(M.placed, { name }))
  return true
}

function nameOf(ec: PilotBuildDeps, id: string): string {
  const part = ec.store.getState().scene.parts.find((p) => p.id === id)
  return part?.type === 'part' ? (getPackage(part.packageId)?.name ?? part.id) : (part?.id ?? id)
}

/** The nearest part under the crosshair that can be edited: not locked (the building) and not already hidden. */
function lookedAt(ec: PilotBuildDeps & Pick<EditorController, 'view'>): string | undefined {
  const parts = ec.store.getState().scene.parts
  return ec.view.pilotLookParts().find((id) => parts.some((p) => p.id === id && !p.locked))
}

/** A build key from the walk (the keymap's pilot.* actions). */
export function pilotBuildAction(ec: PilotBuildDeps & Pick<EditorController, 'view'>, action: string): void {
  const store = ec.store
  const s = store.getState()
  if (s.mode !== 'pilot') return
  const slot = /^pilot\.slot([1-9])$/.exec(action)
  if (slot) {
    if (ec.readOnly) return void store.flashViewportHint(t(M.readOnly))
    store.pickPilotSlot(Number(slot[1]) - 1)
    return
  }
  switch (action) {
    case 'pilot.keys':
      store.togglePilotKeys()
      return
    case 'pilot.inventory':
      if (ec.readOnly) return void store.flashViewportHint(t(M.readOnly))
      store.setPilotInventory(!s.pilotInventory)
      return
    case 'pilot.build':
      if (ec.readOnly) return void store.flashViewportHint(t(M.readOnly))
      store.setPilotBuild(!s.pilotBuild)
      store.flashViewportHint(t(s.pilotBuild ? M.buildOff : M.buildOn))
      return
    case 'pilot.rotate':
      ec.placement.angle += QUARTER_TURN
      return
    case 'pilot.undo':
    case 'pilot.redo': {
      if (ec.readOnly) return void store.flashViewportHint(t(M.readOnly))
      const undo = action === 'pilot.undo'
      if (undo ? !store.canUndo : !store.canRedo) return void store.flashViewportHint(t(undo ? M.nothingToUndo : M.nothingToRedo))
      // put the preview away first: an undo onto a scene that still holds the staged part would bring it back
      stopPilotBuild(ec)
      if (undo) store.undo()
      else store.redo()
      store.flashViewportHint(t(undo ? M.undone : M.redone))
      return
    }
    case 'pilot.remove': {
      if (ec.readOnly) return void store.flashViewportHint(t(M.readOnly))
      const id = lookedAt(ec)
      if (id === undefined) return void store.flashViewportHint(t(M.nothingToRemove))
      const name = nameOf(ec, id)
      stopPilotBuild(ec)
      store.select(id)
      store.deleteSelection()
      store.select(null)
      store.flashViewportHint(t(M.removed, { name }))
      return
    }
    case 'pilot.pick': {
      if (ec.readOnly) return void store.flashViewportHint(t(M.readOnly))
      const id = lookedAt(ec)
      const part = id === undefined ? undefined : s.scene.parts.find((p) => p.id === id)
      if (part?.type !== 'part') return void store.flashViewportHint(t(M.nothingToTake))
      store.holdPilotPart(part.packageId)
      store.flashViewportHint(t(M.taken, { name: nameOf(ec, part.id) }))
      return
    }
  }
}
