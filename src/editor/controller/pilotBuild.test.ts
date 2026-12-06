import { afterEach, describe, expect, it } from 'vitest'
import type { PartInstance, SceneJSON } from '../../core/types'
import { clearPackages, registerPackage } from '../../core/parts/partRegistry'
import { PACKAGE_FORMAT } from '../../core/parts/partPackage'
import type { PartPackage } from '../../core/parts/partPackage'
import { autoWireParams } from './pilotBuild'

const pkg = {
  format: PACKAGE_FORMAT,
  id: 'acme.gate',
  name: 'Safety Gate',
  category: 'Devices',
  params: { tag: { type: 'tag', default: '' }, lampTag: { type: 'tag', default: '' }, width: { type: 'number', default: 1 } },
  behavior: 'definePart({ step(){} })',
  geometry: { kind: 'rig', links: [], joints: [], bounds: { length: 1, width: 1, top: 1 } },
} as unknown as PartPackage
const part = (id: string, params: Record<string, unknown> = {}): PartInstance => ({ id, type: 'part', packageId: 'acme.gate', position: [0, 0, 0], rotationY: 0, params }) as unknown as PartInstance
const scene = (parts: PartInstance[]): SceneJSON => ({ parts }) as unknown as SceneJSON

describe('autoWireParams', () => {
  afterEach(() => clearPackages())

  it('names the tag params of a new part and nothing else', () => {
    registerPackage(pkg)
    expect(autoWireParams(scene([]), part('a'))).toEqual({ tag: 'Safety_Gate_1', lampTag: 'Safety_Gate_1_lamp' })
  })

  it('moves to the next number when a name is taken, and keeps a tag already bound', () => {
    registerPackage(pkg)
    const taken = part('a', { tag: 'Safety_Gate_1', lampTag: 'Safety_Gate_1_lamp' })
    expect(autoWireParams(scene([taken]), part('b'))).toEqual({ tag: 'Safety_Gate_2', lampTag: 'Safety_Gate_2_lamp' })
    expect(autoWireParams(scene([]), part('c', { tag: 'Mine' }))).toEqual({ lampTag: 'Safety_Gate_1_lamp' })
  })
})
