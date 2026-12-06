import { afterEach, describe, expect, it } from 'vitest'
import { clearPackages, registerPackage } from '../../core/parts/partRegistry'
import { PACKAGE_FORMAT } from '../../core/parts/partPackage'
import type { PartPackage } from '../../core/parts/partPackage'
import { lineStatus, qualifyFixes } from './lineStatus'

const pkg = {
  format: PACKAGE_FORMAT,
  id: 'acme.button',
  name: 'Button',
  category: 'Devices',
  params: { tag: { type: 'tag', dir: 'out', stType: 'BOOL', default: '' }, lampTag: { type: 'tag', dir: 'in', stType: 'BOOL', default: '' } },
  behavior: 'definePart({ step(){} })',
  geometry: { kind: 'rig', links: [], joints: [], bounds: { length: 1, width: 1, top: 1 } },
} as unknown as PartPackage
const part = (id: string, params: Record<string, unknown>) => ({ id, type: 'part', packageId: 'acme.button', params, name: id })
const SOURCE = `PROGRAM Line
VAR_INPUT
  Start : BOOL;
  Spare : BOOL;
END_VAR
VAR_OUTPUT
  Lamp : BOOL;
END_VAR
END_PROGRAM`

describe('lineStatus', () => {
  afterEach(() => clearPackages())

  it('tells connected, unknown and unconnected parts apart, and finds unused program tags', () => {
    registerPackage(pkg)
    const s = lineStatus([part('a', { tag: 'Start' }), part('b', { tag: 'Missing' }), part('c', {})] as never, SOURCE)
    expect(s.devices.map((d) => d.state)).toEqual(['connected', 'unknown', 'unconnected'])
    expect(s.counts).toMatchObject({ parts: 3, connected: 1, unknown: 1, unconnected: 1 })
    expect(s.tags.filter((t) => !t.used).map((t) => t.name)).toEqual(['Spare', 'Lamp'])
  })

  it('offers the program tags that fit a field: a tag the part writes is a program input', () => {
    registerPackage(pkg)
    const s = lineStatus([part('a', {})] as never, SOURCE)
    const byKey = Object.fromEntries(s.devices[0]!.fields.map((f) => [f.key, f.options]))
    expect(byKey.tag).toEqual(['Start', 'Spare'])
    expect(byKey.lampTag).toEqual(['Lamp'])
  })

  it('matches a dotted reference by its last name', () => {
    registerPackage(pkg)
    const s = lineStatus([part('a', { tag: 'Line.Start' })] as never, SOURCE)
    expect(s.devices[0]!.state).toBe('connected')
  })

  it('with several programs a bare name needs its program, and the fix is offered', () => {
    registerPackage(pkg)
    const two = SOURCE + '\nPROGRAM Other\nVAR_INPUT\n  Go : BOOL;\nEND_VAR\nEND_PROGRAM'
    const s = lineStatus([part('a', { tag: 'Start' }), part('b', { tag: 'Line.Start' }), part('c', { tag: 'Go' })] as never, two)
    expect(s.devices.map((d) => d.fields[0]!.state)).toEqual(['bare', 'ok', 'bare'])
    expect(qualifyFixes(s)).toEqual([
      { id: 'a', key: 'tag', value: 'Line.Start' },
      { id: 'c', key: 'tag', value: 'Other.Go' },
    ])
    expect(s.devices[0]!.fields[0]!.options).toEqual(['Line.Start', 'Line.Spare', 'Other.Go'])
  })
})
