// The "First automation" assistant (docs/fork-design.md): one click builds a small working line. It places the parts, names
// their signals, and adds the matching starter program (program/templates.ts), so the first run needs nothing else. Each scenario
// says which parts, where, and which tag each one takes: the tag names are the template's own inputs and outputs, which is
// the whole of what "connecting" means in this simulator (a part's tag field = a program variable's name).

import { getPackage } from '../../core/parts/partRegistry'
import { partFootprint } from '../../core/parts/partGeometry'
import { createSdkPart, nextId } from '../../core/scene/scene'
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

export const SCENARIOS: readonly Scenario[] = [
  {
    id: 'conveyor-start-stop',
    template: 'start-stop',
    parts: [
      { packageId: CPU, name: 'PLC', at: [-1.6, -1.4], lift: 0.9, params: {} },
      { packageId: BELT, name: 'Conveyor', at: [0, 0], params: { runTag: 'Run' } },
      { packageId: BUTTON, name: 'Start', at: [-0.6, -1.4], params: { tag: 'Start', text: 'START', buttonColor: '#1f9d3a' } },
      { packageId: BUTTON, name: 'Stop', at: [0.6, -1.4], params: { tag: 'Stop', text: 'STOP', buttonColor: '#b3140f' } },
    ],
  },
  {
    id: 'conveyor-eye',
    template: 'eye-stop',
    parts: [
      { packageId: CPU, name: 'PLC', at: [-1.6, -1.4], lift: 0.9, params: {} },
      { packageId: BELT, name: 'Conveyor', at: [0, 0], params: { runTag: 'Run' } },
      { packageId: EYE, name: 'Eye', at: [0.4, -0.7], lift: 0.9, params: { tag: 'Eye' } },
      { packageId: BUTTON, name: 'Start', at: [-0.6, -1.4], params: { tag: 'Start', text: 'START', buttonColor: '#1f9d3a', momentary: false } },
    ],
  },
  {
    id: 'part-counter',
    template: 'part-counter',
    parts: [
      { packageId: CPU, name: 'PLC', at: [-1.6, -1.4], lift: 0.9, params: {} },
      { packageId: BELT, name: 'Conveyor', at: [0, 0], params: {} },
      { packageId: EYE, name: 'Eye', at: [0.4, -0.7], lift: 0.9, params: { tag: 'Eye' } },
      { packageId: BUTTON, name: 'Reset', at: [-0.6, -1.4], params: { tag: 'Reset', text: 'RESET', buttonColor: '#2b6fd6' } },
    ],
  },
  {
    id: 'traffic-light',
    template: 'traffic-light',
    parts: [
      { packageId: CPU, name: 'PLC', at: [-1.6, -1.4], lift: 0.9, params: {} },
      { packageId: LAMP, name: 'Red lamp', at: [-0.15, 0], lift: 1.2, params: { tag: 'Red', color: '#e53935' } },
      { packageId: LAMP, name: 'Yellow lamp', at: [0, 0], lift: 1.2, params: { tag: 'Yellow', color: '#fbc02d' } },
      { packageId: LAMP, name: 'Green lamp', at: [0.15, 0], lift: 1.2, params: { tag: 'Green', color: '#2fd45a' } },
    ],
  },
  {
    id: 'blinker',
    template: 'blinker',
    parts: [
      { packageId: CPU, name: 'PLC', at: [-1.6, -1.4], lift: 0.9, params: {} },
      { packageId: LAMP, name: 'Lamp', at: [0.2, 0], lift: 1.2, params: { tag: 'Lamp', color: '#ffb020' } },
      { packageId: BUTTON, name: 'Enable', at: [-0.2, 0], params: { tag: 'Enable', text: 'ENABLE', momentary: false } },
    ],
  },
]

/** the free spot to build in: to the right of everything already placed (the building is not counted) */
function anchorOf(scene: SceneJSON): [number, number] {
  const xs = scene.parts.filter((p) => p.type !== 'building').map((p) => p.position[0])
  return [xs.length === 0 ? 0 : Math.max(...xs) + 4, 0]
}

export type BuildResult = { ok: true; program: string; parts: string[] } | { ok: false; error: string }

/** Place the scenario's parts and add its program: two undo steps (the parts, then the program). */
export function buildScenario(store: EditorStore, scenario: Scenario, form: TemplateForm): BuildResult {
  const template = PLC_TEMPLATES.find((t) => t.id === scenario.template)
  if (!template) return { ok: false, error: 'Template not found' }
  let scene = store.getState().scene
  const [ax, az] = anchorOf(scene)
  const placed: PartInstance[] = []
  for (const sp of scenario.parts) {
    const pkg = getPackage(sp.packageId)
    if (!pkg) return { ok: false, error: sp.packageId + ' is not available' }
    const draft = createSdkPart(pkg, nextId(scene, 'part'), [0, 0, 0], sp.rotationY ?? 0, { placed: true, units: scene.units })
    const fp = partFootprint(draft)
    const part = {
      ...draft,
      name: sp.name,
      position: [ax + sp.at[0], -fp.y0 + (sp.lift ?? 0), az + sp.at[1]] as [number, number, number],
      params: { ...draft.params, ...sp.params },
    } as PartInstance
    const packages = scene.packages ?? []
    scene = { ...scene, parts: [...scene.parts, part], ...(packages.some((p) => p.id === pkg.id) ? {} : { packages: [...packages, pkg] }) }
    placed.push(part)
  }
  store.commit('First automation: parts', scene)
  const added = addTemplateProgram(store, template, form)
  if ('error' in added) return { ok: false, error: added.error }
  return { ok: true, program: added.name, parts: scenario.parts.map((p) => p.name) }
}
