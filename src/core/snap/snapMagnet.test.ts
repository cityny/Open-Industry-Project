import { afterEach, describe, expect, it } from 'vitest'
import type { SdkPart } from '../types'
import { findSnap } from './snapFeatures'
import { surfaceAlignPose } from './snapSurfacePose'
import { clearPackages, registerPackage } from '../parts/partRegistry'
import { PACKAGE_FORMAT } from '../parts/partPackage'
import type { PartPackage } from '../parts/partPackage'

// a plain 1 x 1 m box with no declared snap: the magnet is the only thing that can pull it
function pkg(): PartPackage {
  return {
    format: PACKAGE_FORMAT,
    id: 'acme.block',
    name: 'Block',
    category: 'Equipment',
    params: {},
    behavior: 'definePart({ step(){} })',
    geometry: { kind: 'rig', links: [{ name: 'body', shape: { kind: 'box', size: [1, 1, 1] }, offset: [0, 0.5, 0] }], joints: [], bounds: { length: 1, width: 1, top: 1 } },
  } as unknown as PartPackage
}
const block = (id: string, x: number, z: number): SdkPart => ({ id, type: 'part', packageId: 'acme.block', position: [x, 0, z], rotationY: 0, params: {} }) as unknown as SdkPart

describe('magnet snap', () => {
  afterEach(() => clearPackages())

  it('draws a part flush against a neighbour face once it is close', () => {
    registerPackage(pkg())
    const neighbour = block('a', 0, 0)
    // faces would be 0.1 m apart: inside the magnet's reach
    const c = findSnap(block('b', 1.1, 0), { position: [1.1, 0, 0], rotationY: 0 }, [neighbour], { magnet: true })
    expect(c).not.toBeNull()
    expect(c!.pose.position[0]).toBeCloseTo(1, 3)
    expect(c!.via).toBe('magnet -> face')
  })

  it('leaves a part alone beyond the magnet reach', () => {
    registerPackage(pkg())
    const c = findSnap(block('b', 1.6, 0), { position: [1.6, 0, 0], rotationY: 0 }, [block('a', 0, 0)], { magnet: true })
    expect(c).toBeNull()
  })

  it('does nothing when the magnet is off', () => {
    registerPackage(pkg())
    const c = findSnap(block('b', 1.1, 0), { position: [1.1, 0, 0], rotationY: 0 }, [block('a', 0, 0)], { magnet: false })
    expect(c).toBeNull()
  })
})

describe('mounting on a wall', () => {
  afterEach(() => clearPackages())

  it('seats the back flat on the surface and spins about its normal', () => {
    registerPackage(pkg())
    const part = block('m', 0, 0)
    // a wall facing +X at x = 2: the part's +Z turns onto it
    const flat = surfaceAlignPose(part, [2, 1, 0], [1, 0, 0], 2, 0, 0)
    const turned = surfaceAlignPose(part, [2, 1, 0], [1, 0, 0], 2, 0, Math.PI / 2)
    // a 1 x 1 footprint touches the wall at the same distance however it is rolled
    expect(flat.position[0]).toBeCloseTo(turned.position[0], 6)
    expect(flat.position[0]).toBeGreaterThan(2)
    // and rolling changes its orientation, not where it sits
    expect(`${flat.rotationY},${flat.rotationX},${flat.rotationZ}`).not.toBe(`${turned.rotationY},${turned.rotationX},${turned.rotationZ}`)
  })
})
