import { beforeAll, describe, expect, it } from 'vitest'
import { checkLayout } from '../../core/checkLayout'
import { clearPackages } from '../../core/parts/partRegistry'
import type { SceneJSON } from '../../core/types'
import { registerBundledPackages } from '../parts/bundledExamples'
import { placeScenario, SCENARIOS } from './assistant'
import { lineStatus } from './lineStatus'
import { PLC_TEMPLATES, templateCode } from './templates'

beforeAll(() => {
  clearPackages()
  registerBundledPackages()
})

const empty = (): SceneJSON => ({ parts: [] }) as unknown as SceneJSON

describe('First automation scenarios', () => {
  for (const sc of SCENARIOS) {
    it(`${sc.id}: every mounted part sits on its host, and every tag matches the program`, () => {
      const tpl = PLC_TEMPLATES.find((t) => t.id === sc.template)!
      const program = tpl.baseName
      const scene = placeScenario(empty(), sc, program)
      expect(checkLayout(scene.parts).filter((f) => f.kind === 'unseated')).toEqual([])
      // alone, and beside another program (the case that broke bare names)
      const other = 'PROGRAM Other\nVAR_INPUT\n  Go : BOOL;\nEND_VAR\nEND_PROGRAM'
      for (const source of [templateCode(tpl, program), templateCode(tpl, program) + '\n' + other]) {
        const s = lineStatus(scene.parts as never, source)
        expect(s.devices.filter((d) => d.state !== 'connected' && d.fields.some((f) => f.value !== '')).map((d) => d.name + ':' + d.fields.map((f) => f.state))).toEqual([])
      }
    })
  }
})
