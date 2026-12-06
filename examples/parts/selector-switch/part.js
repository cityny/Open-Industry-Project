// Selector Switch - a panel knob with two or three positions (for example Hand - Off - Auto). Use turns it to the
// next position; a tag publishes the position as an integer (0, 1, 2).
// Generic shapes drawn for this project (boxes, cylinders, labels); no maker's housing is copied.
// This is the part's source. npm run build-parts writes behavior.ts and rig.json beside it.

import { box, shell, hex, DARK } from '../_shared/panelGear.js'

let pos = 0

definePart({
  manifest: { id: 'oip.selector-switch', name: 'Selector Switch', category: 'Panel' },
  interactive: true,
  joints: ['spin'],
  params: {
    positions: { type: 'number', default: 3, min: 2, max: 3, step: 1, label: 'Positions', desc: 'Two or three positions.' },
    start: { type: 'number', default: 0, min: 0, max: 2, step: 1, label: 'Start position', group: 'Start state', desc: 'The position at the start (0 is the first).' },
    text: { type: 'string', default: 'H-O-A', label: 'Face label', group: 'Face', desc: 'The legend above the knob.' },
    tag: { type: 'tag', dir: 'out', stType: 'INT', default: '', label: 'Position tag', group: 'Comms', desc: 'The position number: 0, 1 or 2.' },
  },
  rig() {
    return {
      links: [
        box('station', [0.07, 0.09, 0.03], [0, 0.045, 0.015], DARK),
        { name: 'spin', shape: { kind: 'frame' }, offset: [0, 0.035, 0.03] },
        { name: 'knob', parent: 'spin', shape: { kind: 'cylinder', radius: 0.016, height: 0.022 }, offset: [0, 0, 0.011], rotation: [1.5708, 0, 0], color: hex(0x15171a), collision: 'none' },
        box('pointer', [0.004, 0.016, 0.004], [0, 0.008, 0.023], hex(0xf2f2f2), { parent: 'spin' }),
        { name: 'legend', shape: { kind: 'label', textParam: 'text', size: [0.06, 0.016] }, offset: [0, 0.075, 0.0305], collision: 'none' },
        shell([0.07, 0.09, 0.03], [0, 0.045, 0.015]),
      ],
      joints: [{ name: 'spin', link: 'spin', type: 'revolute', axis: [0, 0, 1], min: -1, max: 1 }],
      bounds: { length: 0.07, width: 0.03, top: 0.09 },
    }
  },
  init(ctx) {
    pos = Math.min(Math.round(ctx.params.start), Math.round(ctx.params.positions) - 1)
  },
  step(ctx) {
    const n = Math.round(ctx.params.positions)
    if (ctx.used()) pos = (pos + 1) % n
    // three positions sit at +45, 0 and -45 degrees; two at +30 and -30
    ctx.joints.spin = n === 3 ? (1 - pos) * 0.785 : (0.5 - pos) * 1.05
    if (ctx.params.tag) ctx.writeTag(ctx.params.tag, pos)
  },
})
