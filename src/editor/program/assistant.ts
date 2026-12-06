// The "First automation" assistant (docs/fork-design.md): one click builds a small working line. It places the parts, names
// their signals, and adds the matching starter program (program/templates.ts), so the first run needs nothing else. Each scenario
// says which parts, where, and which tag each one takes: the tag names are the template's own inputs and outputs, which is
// the whole of what "connecting" means in this simulator (a part's tag field = a program variable's name).

import { getPackage } from '../../core/parts/partRegistry'
import { partFootprint } from '../../core/parts/partGeometry'
import { createSdkPart, nextId } from '../../core/scene/scene'
import { findSnap } from '../../core/snap/snapFeatures'
import type { PartInstance, SceneJSON } from '../../core/types'
import type { EditorStore } from '../store/store'
import { addTemplateProgram, PLC_TEMPLATES } from './templates'
import type { TemplateForm } from './templates'

type ParamValue = string | number | boolean

interface ScenarioPart {
  packageId: string
  name: string
  /** metres from the scenario's anchor, along x and z */
  at: [number, number]
  /** metres above the floor-resting height */
  lift?: number
  rotationY?: number
  /** the part this one is mounted on: its pose is solved by the app's own snapping against that host */
  host?: string
  /** which program tag each tag field takes; the program's name is put in front, so it also works with several programs */
  params: Record<string, ParamValue>
}

export interface Scenario {
  id: string
  template: string
  parts: readonly ScenarioPart[]
}

const BELT = 'oip.belt-conveyor'
const BUTTON = 'oip.push-button'
const EYE = 'oip.diffuse-sensor'
const LAMP = 'oip.pilot-light'
const CPU = 'oip.plc-cpu'
const PANEL = 'oip.control-cabinet'

/** a control cabinet the buttons are mounted on, and the PLC CPU beside it */
const PANEL_PARTS: readonly ScenarioPart[] = [
  { packageId: PANEL, name: 'Panel', at: [-1.2, -1.6], params: { text: 'PANEL' } },
  { packageId: CPU, name: 'PLC', at: [-2.2, -1.6], params: {} },
]
const button = (name: string, tag: string, x: number, extra: Record<string, ParamValue> = {}): ScenarioPart => ({
  packageId: BUTTON,
  name,
  at: [-1.2 + x, -1.6 + 0.14],
  lift: 0.55,
  host: 'Panel',
  params: { tag, text: name.toUpperCase(), ...extra },
})

export const SCENARIOS: readonly Scenario[] = [
  {
    id: 'conveyor-start-stop',
    template: 'start-stop',
    parts: [
      ...PANEL_PARTS,
      { packageId: BELT, name: 'Conveyor', at: [0, 0], params: { runTag: 'Run' } },
      button('Start', 'Start', -0.12, { buttonColor: '#1f9d3a' }),
      button('Stop', 'Stop', 0.12, { buttonColor: '#b3140f' }),
    ],
  },
  {
    id: 'conveyor-eye',
    template: 'eye-stop',
    parts: [
      ...PANEL_PARTS,
      { packageId: BELT, name: 'Conveyor', at: [0, 0], params: { runTag: 'Run' } },
      { packageId: EYE, name: 'Eye', at: [0.4, -0.45], lift: 0.1, host: 'Conveyor', params: { tag: 'Eye' } },
      button('Start', 'Start', 0, { buttonColor: '#1f9d3a', momentary: false }),
    ],
  },
  {
    id: 'part-counter',
    template: 'part-counter',
    parts: [
      ...PANEL_PARTS,
      { packageId: BELT, name: 'Conveyor', at: [0, 0], params: {} },
      { packageId: EYE, name: 'Eye', at: [0.4, -0.45], lift: 0.1, host: 'Conveyor', params: { tag: 'Eye' } },
      button('Reset', 'Reset', 0, { buttonColor: '#2b6fd6' }),
    ],
  },
  {
    id: 'traffic-light',
    template: 'traffic-light',
    parts: [
      { packageId: LAMP, name: 'Red lamp', at: [-0.15, 0], lift: 1.2, params: { tag: 'Red', color: '#e53935' } },
      { packageId: LAMP, name: 'Yellow lamp', at: [0, 0], lift: 1.2, params: { tag: 'Yellow', color: '#fbc02d' } },
      { packageId: LAMP, name: 'Green lamp', at: [0.15, 0], lift: 1.2, params: { tag: 'Green', color: '#2fd45a' } },
      { packageId: CPU, name: 'PLC', at: [-1, 0], params: {} },
    ],
  },
  {
    id: 'blinker',
    template: 'blinker',
    parts: [
      ...PANEL_PARTS,
      { packageId: LAMP, name: 'Lamp', at: [0.2, 0], lift: 1.2, params: { tag: 'Lamp', color: '#ffb020' } },
      button('Enable', 'Enable', 0, { momentary: false }),
    ],
  },
]

/** the free spot to build in: to the right of everything already placed (the building is not counted) */
function anchorOf(scene: SceneJSON): [number, number] {
  const xs = scene.parts.filter((p) => p.type !== 'building').map((p) => p.position[0])
  return [xs.length === 0 ? 0 : Math.max(...xs) + 4, 0]
}

/** a tag field of a part: the SDK's `tag` param or any `...Tag` */
const isTagKey = (k: string): boolean => k === 'tag' || /Tag$/.test(k)

/**
 * The scene with the scenario's parts added. Mounted parts (a button on the panel, an eye on the conveyor) take the pose the app's
 * own snapping gives them, so each sits on its host as if it had been dropped there. `program` is the PROGRAM's name: it goes in front
 * of every tag name (`Blinker.Enable`), which is what a project with more than one program needs.
 */
export function placeScenario(base: SceneJSON, scenario: Scenario, program: string): SceneJSON {
  let scene = base
  const [ax, az] = anchorOf(scene)
  const byName = new Map<string, PartInstance>()
  for (const sp of scenario.parts) {
    const pkg = getPackage(sp.packageId)
    if (!pkg) throw new Error(sp.packageId + ' is not available')
    const draft = createSdkPart(pkg, nextId(scene, 'part'), [0, 0, 0], sp.rotationY ?? 0, { placed: true, units: scene.units })
    const fp = partFootprint(draft)
    const tags = Object.fromEntries(Object.entries(sp.params).map(([k, v]) => [k, isTagKey(k) && typeof v === 'string' && v !== '' ? program + '.' + v : v]))
    let part = {
      ...draft,
      name: sp.name,
      position: [ax + sp.at[0], -fp.y0 + (sp.lift ?? 0), az + sp.at[1]] as [number, number, number],
      params: { ...draft.params, ...tags },
    } as PartInstance
    const host = sp.host ? byName.get(sp.host) : undefined
    if (host) {
      const snap = findSnap(part, { position: part.position, rotationY: part.rotationY }, [host])
      if (snap) {
        part = {
          ...part,
          position: [...snap.pose.position] as [number, number, number],
          rotationY: snap.pose.rotationY,
          params: { ...part.params, ...(snap.paramOverrides ?? {}) },
          ...(snap.attach ? { parent: host.id } : {}),
        } as PartInstance
      }
    }
    const packages = scene.packages ?? []
    scene = { ...scene, parts: [...scene.parts, part], ...(packages.some((p) => p.id === pkg.id) ? {} : { packages: [...packages, pkg] }) }
    byName.set(sp.name, part)
  }
  return scene
}

export type BuildResult = { ok: true; program: string; parts: string[] } | { ok: false; error: string }

/** Add the scenario's program, then place its parts with their tags named after it: two undo steps. */
export function buildScenario(store: EditorStore, scenario: Scenario, form: TemplateForm): BuildResult {
  const template = PLC_TEMPLATES.find((t) => t.id === scenario.template)
  if (!template) return { ok: false, error: 'Template not found' }
  const added = addTemplateProgram(store, template, form)
  if ('error' in added) return { ok: false, error: added.error }
  try {
    store.commit('First automation: parts', placeScenario(store.getState().scene, scenario, added.name))
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
  return { ok: true, program: added.name, parts: scenario.parts.map((p) => p.name) }
}
