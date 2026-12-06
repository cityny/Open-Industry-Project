import { afterEach, describe, expect, it } from 'vitest'
import { clearPackages, registerPackage } from '../../core/parts/partRegistry'
import { PACKAGE_FORMAT } from '../../core/parts/partPackage'
import type { PartPackage } from '../../core/parts/partPackage'
import type { PartInstance } from '../../core/types'
import { computeCables, CPU_PACKAGE } from './cables'

const rig = { kind: 'rig', links: [{ name: 'b', shape: { kind: 'box', size: [0.1, 0.1, 0.1] }, offset: [0, 0.05, 0] }], joints: [], bounds: { length: 0.1, width: 0.1, top: 0.1 } }
const button = { format: PACKAGE_FORMAT, id: 'acme.button', name: 'Button', category: 'Devices', params: { tag: { type: 'tag', dir: 'out', stType: 'BOOL', default: '' } }, behavior: 'definePart({ step(){} })', geometry: rig } as unknown as PartPackage
const cpu = { format: PACKAGE_FORMAT, id: CPU_PACKAGE, name: 'PLC CPU', category: 'Panel', params: { runTag: { type: 'tag', dir: 'in', stType: 'BOOL', default: '' } }, behavior: 'definePart({ step(){} })', geometry: rig } as unknown as PartPackage
const at = (id: string, packageId: string, x: number, params: Record<string, unknown> = {}): PartInstance => ({ id, type: 'part', packageId, position: [x, 0, 0], rotationY: 0, params, name: id }) as unknown as PartInstance
const SOURCE = 'PROGRAM P\nVAR_INPUT\n  Start : BOOL;\nEND_VAR\nEND_PROGRAM'

describe('computeCables', () => {
  afterEach(() => clearPackages())

  it('draws a cable from each connected part to the CPU, and none without a CPU', () => {
    registerPackage(button)
    registerPackage(cpu)
    const parts = [at('a', 'acme.button', 1, { tag: 'Start' }), at('b', 'acme.button', 2, {}), at('c', CPU_PACKAGE, 0)]
    const cables = computeCables(parts, SOURCE)
    expect(cables).toHaveLength(1)
    expect(cables[0]!.points).toHaveLength(5)
    expect(computeCables(parts.slice(0, 2), SOURCE)).toEqual([])
  })

  it('goes away when the tag is not one the program declares', () => {
    registerPackage(button)
    registerPackage(cpu)
    expect(computeCables([at('a', 'acme.button', 1, { tag: 'Nope' }), at('c', CPU_PACKAGE, 0)], SOURCE)).toEqual([])
  })
})
