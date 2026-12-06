// Power Supply - a 24 V DC supply with an OK lamp. Use switches the mains by hand; the output tag reads true while
// the supply is up, so a program can watch for a lost supply. The Fault param drops the output.
// Generic shapes drawn for this project (boxes, cylinders, labels); no maker's housing is copied.
// This is the part's source. npm run build-parts writes behavior.ts and rig.json beside it.

import { box, shell, hex, GRAY, DARK } from '../_shared/panelGear.js'

let on = true

definePart({
  manifest: { id: 'oip.power-supply', name: 'Power Supply 24 V', category: 'Panel' },
  interactive: true,
  lamps: ['ok'],
  params: {
    startOn: { type: 'boolean', default: true, label: 'Starts on', group: 'Start state', desc: 'The supply starts powered.' },
    fault: { type: 'boolean', default: false, label: 'Fault', group: 'Start state', desc: 'The output is down: the OK lamp is dark and the tag reads false.' },
    text: { type: 'string', default: '24 V DC', label: 'Name plate', group: 'Face', desc: 'The label on the front.' },
    tag: { type: 'tag', dir: 'out', stType: 'BOOL', default: '', label: 'Output OK tag', group: 'Comms', desc: 'True while the 24 V output is up.' },
  },
  rig() {
    return {
      links: [
        box('body', [0.09, 0.09, 0.07], [0, 0.045, 0.035], GRAY),
        box('front', [0.08, 0.075, 0.004], [0, 0.045, 0.072], DARK),
        { name: 'ok', shape: { kind: 'box', size: [0.012, 0.008, 0.004] }, offset: [-0.026, 0.07, 0.076], collision: 'none', lamps: [{ emissive: hex(0x35e06a), offColor: hex(0x0f2a18) }] },
        { name: 'plate', shape: { kind: 'label', textParam: 'text', size: [0.06, 0.02] }, offset: [0.008, 0.07, 0.0745], collision: 'none' },
        box('terminals', [0.07, 0.012, 0.01], [0, 0.012, 0.074], hex(0x2f3338)),
        shell([0.09, 0.09, 0.07], [0, 0.045, 0.035]),
      ],
      joints: [],
      bounds: { length: 0.09, width: 0.07, top: 0.09 },
    }
  },
  init(ctx) {
    on = !!ctx.params.startOn
  },
  step(ctx) {
    if (ctx.used()) on = !on
    const up = on && !ctx.params.fault
    ctx.lamps.ok = up
    if (ctx.params.tag) ctx.writeTag(ctx.params.tag, up)
  },
})
