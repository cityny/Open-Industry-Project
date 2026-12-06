import { describe, expect, it } from 'vitest'
import { diagnostics, parseDocument } from '../../plc'
import { PLC_TEMPLATES, templateCode } from './templates'

describe('PLC templates', () => {
  for (const tpl of PLC_TEMPLATES) {
    it(`${tpl.id} compiles clean and is one named PROGRAM`, () => {
      const code = templateCode(tpl, tpl.baseName)
      expect(diagnostics(code).filter((d) => d.severity !== 'warning' && d.severity !== 'info')).toEqual([])
      const blocks = parseDocument(code).blocks
      expect(blocks).toHaveLength(1)
      expect(blocks[0]!.name).toBe(tpl.baseName)
    })
  }
})
