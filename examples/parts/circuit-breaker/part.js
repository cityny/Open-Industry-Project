// Circuit Breaker - a one-pole miniature breaker on a DIN rail. Use flips the lever; a tag publishes whether it is
// closed (on). A trip tag from the program throws it open and it stays open until it is switched on again by hand,
// as a real breaker does.
// Generic shapes drawn for this project (boxes, cylinders, labels); no maker's housing is copied.
// This is the part's source. npm run build-parts writes behavior.ts and rig.json beside it.

import { box, shell, hex, GRAY, DARK } from '../_shared/panelGear.js'

const ON = -0.35 // lever angle when on, radians
let closed = true

definePart({
  manifest: { id: 'oip.circuit-breaker', name: 'Circuit Breaker', category: 'Panel' },
  interactive: true,
  joints: ['lever'],
  params: {
    startOn: { type: 'boolean', default: true, label: 'Starts on', group: 'Start state', desc: 'The breaker starts closed.' },
    text: { type: 'string', default: 'C16', label: 'Rating plate', group: 'Face', desc: 'The label on the front, such as C16.' },
    tag: { type: 'tag', dir: 'out', stType: 'BOOL', default: '', label: 'Closed tag', group: 'Comms', desc: 'True while the breaker is on.' },
    tripTag: { type: 'tag', dir: 'in', stType: 'BOOL', default: '', label: 'Trip tag', group: 'Comms', desc: 'The program sets this TRUE to throw the breaker open.' },
  },
  rig() {
    return {
      links: [
        box('body', [0.018, 0.09, 0.06], [0, 0.045, 0.03], GRAY),
        box('front', [0.014, 0.05, 0.004], [0, 0.045, 0.062], DARK),
        { name: 'pivot', shape: { kind: 'frame' }, offset: [0, 0.045, 0.064] },
        box('lever', [0.008, 0.026, 0.008], [0, 0.0, 0.004], hex(0xe8e8e8), { parent: 'pivot' }),
        { name: 'plate', shape: { kind: 'label', textParam: 'text', size: [0.014, 0.012] }, offset: [0, 0.078, 0.0645], collision: 'none' },
        shell([0.018, 0.09, 0.06], [0, 0.045, 0.03]),
      ],
      joints: [{ name: 'lever', link: 'pivot', type: 'revolute', axis: [1, 0, 0], min: -0.6, max: 0.6 }],
      bounds: { length: 0.018, width: 0.06, top: 0.09 },
    }
  },
  init(ctx) {
    closed = !!ctx.params.startOn
  },
  step(ctx) {
    if (ctx.used()) closed = !closed
    const trip = ctx.params.tripTag && ctx.tagDriven(ctx.params.tripTag) ? ctx.readTag(ctx.params.tripTag) : false
    if (trip) closed = false
    ctx.joints.lever = closed ? ON : -ON
    if (ctx.params.tag) ctx.writeTag(ctx.params.tag, closed)
  },
})
