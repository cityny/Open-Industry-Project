// HMI Panel - an operator touch-panel: a bezel and a screen showing a title, up to four live readouts, two status
// lamps and an alarm lamp, each bound to a tag, so the screen follows the program. It is the 3D stand-in for an
// operator screen; a free-form screen editor is a later step. Generic shapes drawn for this project. This is the
// part's source.

import { box, shell, hex, DARK } from '../_shared/panelGear.js'

const SCREEN_ON = hex(0x1d4f7a)
const SCREEN_OFF = hex(0x0a0d12)
const ROWS = [1, 2, 3, 4]
const ROW_Y = [0.122, 0.097, 0.072, 0.047]

const rowParams = {}
ROWS.forEach((n) => {
  const first = n === 1
  rowParams['caption' + (first ? '' : n)] = { type: 'string', default: first ? 'Count' : '', label: 'Readout ' + n + ' name', group: 'Readouts', desc: 'The name shown before the value on row ' + n + '. Leave empty to hide the row.' }
  rowParams['unit' + (first ? '' : n)] = { type: 'string', default: '', label: 'Readout ' + n + ' unit', group: 'Readouts', desc: 'Shown after the value, such as pcs or %.' }
  rowParams[first ? 'valueTag' : 'valueTag' + n] = { type: 'tag', dir: 'in', stType: 'DINT', default: '', label: 'Readout ' + n + ' tag', group: 'Comms', desc: 'The tag whose number row ' + n + ' shows.' }
})

definePart({
  manifest: { id: 'oip.hmi-panel', name: 'HMI Panel', category: 'Panel' },
  lamps: ['screen', 'lamp1', 'lamp2', 'alarm'],
  params: {
    title: { type: 'string', default: 'LINE 1', label: 'Title', group: 'Screen', desc: 'The heading across the top of the screen.' },
    ...rowParams,
    lamp1Text: { type: 'string', default: 'RUN', label: 'Lamp 1 name', group: 'Lamps', desc: 'The label of the first status lamp.' },
    lamp1Tag: { type: 'tag', dir: 'in', stType: 'BOOL', default: '', label: 'Lamp 1 tag', group: 'Comms', desc: 'The lamp lights while this tag is TRUE.' },
    lamp2Text: { type: 'string', default: 'READY', label: 'Lamp 2 name', group: 'Lamps', desc: 'The label of the second status lamp.' },
    lamp2Tag: { type: 'tag', dir: 'in', stType: 'BOOL', default: '', label: 'Lamp 2 tag', group: 'Comms', desc: 'The lamp lights while this tag is TRUE.' },
    alarmTag: { type: 'tag', dir: 'in', stType: 'BOOL', default: '', label: 'Alarm tag', group: 'Comms', desc: 'While TRUE the alarm lamp blinks red and the title reads ALARM.' },
    powerTag: { type: 'tag', dir: 'in', stType: 'BOOL', default: '', label: 'Power tag (optional)', group: 'Comms', desc: 'When set, the screen is dark while this tag is FALSE.' },
  },
  rig() {
    const row = (n) => ({ name: 'row' + n, shape: { kind: 'label', textFrom: 'row' + n, size: [0.2, 0.022] }, offset: [0, ROW_Y[n - 1], 0.0325], collision: 'none' })
    const lamp = (name, x, emissive, off) => ({ name, shape: { kind: 'box', size: [0.012, 0.01, 0.004] }, offset: [x, 0.018, 0.0325], collision: 'none', lamps: [{ emissive, offColor: off }] })
    return {
      links: [
        box('bezel', [0.26, 0.19, 0.03], [0, 0.095, 0.015], DARK),
        { name: 'screen', shape: { kind: 'box', size: [0.23, 0.15, 0.002] }, offset: [0, 0.095, 0.031], collision: 'none', lamps: [{ emissive: SCREEN_ON, offColor: SCREEN_OFF }] },
        { name: 'heading', shape: { kind: 'label', textFrom: 'heading', size: [0.2, 0.026] }, offset: [0, 0.15, 0.0325], collision: 'none' },
        row(1), row(2), row(3), row(4),
        lamp('lamp1', -0.09, hex(0x35e06a), hex(0x0f2a18)),
        { name: 'lamp1Label', shape: { kind: 'label', textParam: 'lamp1Text', size: [0.045, 0.016] }, offset: [-0.06, 0.018, 0.0325], collision: 'none' },
        lamp('lamp2', 0.0, hex(0xffb020), hex(0x2a1f08)),
        { name: 'lamp2Label', shape: { kind: 'label', textParam: 'lamp2Text', size: [0.045, 0.016] }, offset: [0.03, 0.018, 0.0325], collision: 'none' },
        lamp('alarm', 0.08, hex(0xff3b30), hex(0x2a0f0d)),
        shell([0.26, 0.19, 0.03], [0, 0.095, 0.015]),
      ],
      joints: [],
      bounds: { length: 0.26, width: 0.03, top: 0.19 },
    }
  },
  step(ctx) {
    const p = ctx.params
    const read = (tag, fallback) => (tag && ctx.tagDriven(tag) ? ctx.readTag(tag) : fallback)
    const on = read(p.powerTag, true)
    ctx.lamps.screen = on
    const alarm = on && read(p.alarmTag, false)
    ctx.lamps.lamp1 = on && read(p.lamp1Tag, false)
    ctx.lamps.lamp2 = on && read(p.lamp2Tag, false)
    ctx.lamps.alarm = alarm && Math.floor(ctx.simTime * 2) % 2 === 0
    if (!on) return
    ctx.display('heading', alarm ? 'ALARM  ' + p.title : p.title)
    ROWS.forEach((n) => {
      const cap = n === 1 ? p.caption : p['caption' + n]
      if (!cap) return
      const tag = n === 1 ? p.valueTag : p['valueTag' + n]
      const unit = n === 1 ? p.unit : p['unit' + n]
      const v = tag ? Math.round(ctx.readNumber(tag)) : 0
      ctx.display('row' + n, cap + ': ' + v + (unit ? ' ' + unit : ''))
    })
  },
})
