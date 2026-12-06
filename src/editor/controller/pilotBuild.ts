// Building from the walk (docs/fork-design.md): the held part follows the crosshair as a staged preview, E or a
// click places it, and the other build keys remove, take, turn, undo and redo. It reuses the placement session
// (./placement.ts) with the viewport centre standing in for the cursor, and every edit goes through the store's
// own commit, so each placement is one undo step. Pilot mode is the only mode this runs in.

import { getPackage } from '../../core/parts/partRegistry'
import type { PartInstance, SceneJSON } from '../../core/types'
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
  nothingToMove: 'Nothing to move there',
  moving: 'Moving {name}: E puts it down, X deletes it, B cancels',
  moved: 'Moved {name}',
  cancelled: 'Move cancelled',
  nothingToEdit: 'Nothing to edit there',
  wireOn: 'New parts get their signals named',
  wireOff: 'New parts keep their signals unnamed',
  wired: 'Placed {name}: {count} signals named, see the Watch panel',
})

/** what building reads and drives: the placement session and its helpers, plus the viewport it aims through */
export type PilotBuildDeps = PlacementDeps & Pick<EditorController, 'placement' | 'container'>

const QUARTER_TURN = Math.PI / 2
/** one wheel notch turns the held part this much, the same each way */
const WHEEL_TURN = Math.PI / 12

/** the grab the preview session is set up for, so a new grab (or none) starts a fresh one */
let grabKey: string | null = null
/** the grabbed part as the preview last posed it */
let grabPose: PartInstance | null = null

function holding(ec: PilotBuildDeps): string | null {
  const s = ec.store.getState()
  const ok = s.mode === 'pilot' && s.pilotBuild && s.pilotPackageId !== null && !s.pilotInventory && !ec.readOnly
  return ok ? s.pilotPackageId : null
}

/** End the preview session, putting the scene back as it was before the staged part. Safe to call at any time. */
export function stopPilotBuild(ec: PilotBuildDeps): void {
  grabKey = null
  grabPose = null
  if (ec.placement.session) endPlacingSession(ec.placement, ec)
}

function grabbing(ec: PilotBuildDeps): string | null {
  const s = ec.store.getState()
  return s.mode === 'pilot' && !ec.readOnly ? s.pilotGrab : null
}

/** Keep the part being moved posed under the crosshair, staged in place of where it stood. */
function tickGrab(ec: PilotBuildDeps, id: string): void {
  const pl = ec.placement
  const orig = (pl.session && grabKey === id ? pl.session.base : ec.store.getState().scene).parts.find((p) => p.id === id)
  if (orig?.type !== 'part' || !getPackage(orig.packageId)) {
    stopPilotBuild(ec)
    ec.store.setPilotGrab(null)
    return
  }
  if (!pl.session || grabKey !== id) {
    stopPilotBuild(ec)
    pl.pendingPackageId = orig.packageId
    pl.angle = 0
    beginPlacingSession(pl, ec, 'part')
    if (pl.session) pl.session.exclude = new Set([pl.session.id, id])
    grabKey = id
  }
  const session = pl.session
  if (!session) return
  const r = ec.container.getBoundingClientRect()
  const preview = computePlacing(pl, ec, 'part', r.left + r.width / 2, r.top + r.height / 2, false)
  pl.preview = preview
  if (!preview) return
  const p = preview.part
  const moved = {
    ...orig,
    position: [...p.position] as [number, number, number],
    rotationY: p.rotationY,
    rotationX: p.rotationX ?? 0,
    rotationZ: p.rotationZ ?? 0,
    params: { ...orig.params, ...(preview.candidate?.paramOverrides ?? {}) },
  } as PartInstance
  const last = grabPose
  if (last && last.rotationY === moved.rotationY && last.rotationX === moved.rotationX && last.rotationZ === moved.rotationZ && last.position[0] === moved.position[0] && last.position[1] === moved.position[1] && last.position[2] === moved.position[2]) return
  grabPose = moved
  const next: SceneJSON = { ...session.base, parts: session.base.parts.map((x) => (x.id === id ? moved : x)) }
  session.staged = next
  ec.store.setTransient(next)
}

/** E or a click while moving a part: put it down where it is posed, as one undo step. */
function dropGrab(ec: PilotBuildDeps, id: string): void {
  const session = ec.placement.session
  const moved = grabPose
  if (!session || !moved || grabKey !== id) return
  const base = session.base
  const name = nameOf(ec, id)
  const next: SceneJSON = { ...base, parts: base.parts.map((x) => (x.id === id ? moved : x)) }
  stopPilotBuild(ec)
  ec.store.commit('Move ' + name, next, { before: base })
  ec.store.select(null)
  ec.store.setPilotGrab(null)
  ec.store.flashViewportHint(t(M.moved, { name }))
}

/** Once per frame: keep the held part's preview under the crosshair. */
export function pilotBuildTick(ec: PilotBuildDeps): void {
  const grab = grabbing(ec)
  if (grab !== null) {
    tickGrab(ec, grab)
    return
  }
  if (grabKey !== null) stopPilotBuild(ec)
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
  const grab = grabbing(ec)
  if (grab !== null) {
    dropGrab(ec, grab)
    return true
  }
  if (holding(ec) === null) return false
  const preview = ec.placement.preview
  if (!preview || !ec.placement.session) return true
  const name = getPackage(preview.part.type === 'part' ? preview.part.packageId : '')?.name ?? ''
  const s = ec.store.getState()
  const tags = s.pilotAutoWire ? autoWireParams(s.scene, preview.part) : {}
  const count = Object.keys(tags).length
  placePart(ec.placement, ec, 'part', count > 0 ? { ...preview, part: { ...preview.part, params: { ...preview.part.params, ...tags } } as PartInstance } : preview)
  ec.store.select(null)
  ec.store.flashViewportHint(count > 0 ? t(M.wired, { name, count }) : t(M.placed, { name }))
  return true
}

function nameOf(ec: PilotBuildDeps, id: string): string {
  const part = ec.store.getState().scene.parts.find((p) => p.id === id)
  return part?.type === 'part' ? (getPackage(part.packageId)?.name ?? part.id) : (part?.id ?? id)
}

/** A name safe for a program: letters, digits and underscores, not starting with a digit. */
function identifier(text: string): string {
  const id = text.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '')
  return /^[A-Za-z]/.test(id) ? id : 'P_' + id
}

/**
 * Name the tags of a part about to be placed, so its signals exist for the program and the Watch panel without a trip
 * to the Inspector: `<Part>_<n>` for its main tag and `<Part>_<n>_<field>` for the others. A tag already bound is kept,
 * and a name already used by another part is skipped by moving to the next number.
 */
export function autoWireParams(scene: SceneJSON, part: PartInstance): Record<string, string> {
  if (part.type !== 'part') return {}
  const pkg = getPackage(part.packageId)
  const keys = Object.entries(pkg?.params ?? {}).filter(([k, d]) => d.type === 'tag' && !String(part.params[k] ?? ''))
  if (!pkg || keys.length === 0) return {}
  const used = new Set<string>()
  for (const p of scene.parts) for (const v of Object.values(p.type === 'part' ? p.params : {})) if (typeof v === 'string') used.add(v)
  const base = identifier(pkg.name)
  const named = (n: number): Record<string, string> =>
    Object.fromEntries(keys.map(([k]) => [k, k === 'tag' ? `${base}_${n}` : `${base}_${n}_${k.replace(/Tag$/, '')}`]))
  for (let n = 1; n < 1000; n++) {
    const names = named(n)
    if (!Object.values(names).some((v) => used.has(v))) return names
  }
  return {}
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
    case 'pilot.wire':
      store.togglePilotAutoWire()
      store.flashViewportHint(t(s.pilotAutoWire ? M.wireOff : M.wireOn))
      return
    case 'pilot.inventory':
      if (ec.readOnly) return void store.flashViewportHint(t(M.readOnly))
      store.setPilotInventory(!s.pilotInventory)
      return
    case 'pilot.build':
      if (ec.readOnly) return void store.flashViewportHint(t(M.readOnly))
      if (s.pilotGrab !== null) {
        stopPilotBuild(ec)
        store.setPilotGrab(null)
        return void store.flashViewportHint(t(M.cancelled))
      }
      store.setPilotBuild(!s.pilotBuild)
      store.flashViewportHint(t(s.pilotBuild ? M.buildOff : M.buildOn))
      return
    case 'pilot.rotate':
      ec.placement.angle += QUARTER_TURN
      return
    case 'pilot.turnLeft':
      ec.placement.angle -= WHEEL_TURN
      return
    case 'pilot.turnRight':
      ec.placement.angle += WHEEL_TURN
      return
    case 'pilot.grab': {
      if (ec.readOnly) return void store.flashViewportHint(t(M.readOnly))
      if (s.pilotGrab !== null) return
      const id = lookedAt(ec)
      const part = id === undefined ? undefined : s.scene.parts.find((p) => p.id === id)
      if (part?.type !== 'part') return void store.flashViewportHint(t(M.nothingToMove))
      stopPilotBuild(ec)
      store.setPilotGrab(part.id)
      store.flashViewportHint(t(M.moving, { name: nameOf(ec, part.id) }))
      return
    }
    case 'pilot.edit': {
      const id = lookedAt(ec)
      if (id === undefined) return void store.flashViewportHint(t(M.nothingToEdit))
      stopPilotBuild(ec)
      store.exitPilot()
      store.select(id)
      return
    }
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
      const id = s.pilotGrab ?? lookedAt(ec)
      if (id === undefined) return void store.flashViewportHint(t(M.nothingToRemove))
      const name = nameOf(ec, id)
      stopPilotBuild(ec)
      store.setPilotGrab(null)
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
