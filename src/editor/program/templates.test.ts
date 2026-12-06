import { describe, expect, it } from 'vitest'
import { diagnostics, parseDocument } from '../../plc'
import { PLC_TEMPLATES, templateCode } from './templates'
import type { TemplateForm } from './templates'

describe('PLC templates', () => {
  for (const tpl of PLC_TEMPLATES) {
    const forms: TemplateForm[] = tpl.ladder ? ['text', 'ladder'] : ['text']
    for (const form of forms) {
      it(`${tpl.id} (${form}) compiles clean and is one named PROGRAM`, () => {
        const code = templateCode(tpl, tpl.baseName, form)
        expect(diagnostics(code).filter((d) => d.severity !== 'warning' && d.severity !== 'info')).toEqual([])
        const blocks = parseDocument(code).blocks
        expect(blocks).toHaveLength(1)
        expect(blocks[0]!.name).toBe(tpl.baseName)
      })
    }
  }
  it('every template has a ladder form', () => {
    expect(PLC_TEMPLATES.filter((t) => !t.ladder).map((t) => t.id)).toEqual([])
  })
})
