// HMI Panel - an operator touch-panel: a bezel and a screen showing a title and one live value. The value is read
// from a tag, so the screen follows the program. It is the 3D stand-in for an operator screen; a full screen editor
// (pages, buttons, bars) is a later step. Generic shapes drawn for this project. This is the part's source.

import { box, shell, hex, DARK } from '../_shared/panelGear.js'

const SCREEN_ON = hex(0x1d4f7a)
const SCREEN_OFF = hex(0x0a0d12)

definePart({
  manifest: { id: 'oip.hmi-panel', name: 'HMI Panel', category: 'Panel' },
  lamps: ['screen'],
  params: {
    title: { type: 'string', default: 'LINE 1', label: 'Title', group: 'Screen', desc: 'The heading across the top of the screen.' },
    caption: { type: 'string', default: 'Count', label: 'Value name', group: 'Screen', desc: 'The name shown before the live value.' },
    unit: { type: 'string', default: '', label: 'Unit', group: 'Screen', desc: 'Shown after the value, such as pcs or %.' },
    valueTag: { type: 'tag', dir: 'in', stType: 'DINT', default: '', label: 'Value tag', group: 'Comms', desc: 'The tag whose number the screen shows.' },
    powerTag: { type: 'tag', dir: 'in', stType: 'BOOL', default: '', label: 'Power tag (optional)', group: 'Comms', desc: 'When set, the screen is dark while this tag is FALSE.' },
  },
  rig() {
    return {
      links: [
        box('bezel', [0.26, 0.19, 0.03], [0, 0.095, 0.015], DARK),
        { name: 'screen', shape: { kind: 'box', size: [0.23, 0.15, 0.002] }, offset: [0, 0.095, 0.031], collision: 'none', lamps: [{ emissive: SCREEN_ON, offColor: SCREEN_OFF }] },
        { name: 'heading', shape: { kind: 'label', textParam: 'title', size: [0.2, 0.03] }, offset: [0, 0.15, 0.0325], collision: 'none' },
        { name: 'reading', shape: { kind: 'label', textFrom: 'reading', size: [0.2, 0.05] }, offset: [0, 0.09, 0.0325], collision: 'none' },
        shell([0.26, 0.19, 0.03], [0, 0.095, 0.015]),
      ],
      joints: [],
      bounds: { length: 0.26, width: 0.03, top: 0.19 },
    }
  },
  step(ctx) {
    const on = ctx.params.powerTag && ctx.tagDriven(ctx.params.powerTag) ? ctx.readTag(ctx.params.powerTag) : true
    ctx.lamps.screen = on
    if (on) {
      const v = ctx.params.valueTag ? Math.round(ctx.readNumber(ctx.params.valueTag)) : 0
      ctx.display('reading', ctx.params.caption + ': ' + v + (ctx.params.unit ? ' ' + ctx.params.unit : ''))
    }
  },
})
