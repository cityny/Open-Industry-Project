// Circuit Breaker - a one-pole miniature breaker on a DIN rail. Use flips the lever; a tag publishes whether it is
// closed (on). A trip tag from the program throws it open and it stays open until it is switched on again by hand,
// as a real breaker does.
// Generic shapes drawn for this project (boxes, cylinders, labels); no maker's housing is copied.
// This is the part's source. npm run build-parts writes behavior.ts and rig.json beside it.

const ON = -0.35 // lever angle when on, radians
let closed = true

definePart({
  interactive: true,
  joints: ['lever'],
  params: {
    startOn: { type: 'boolean', default: true, label: 'Starts on', group: 'Start state', desc: 'The breaker starts closed.' },
    text: { type: 'string', default: 'C16', label: 'Rating plate', group: 'Face', desc: 'The label on the front, such as C16.' },
    tag: { type: 'tag', dir: 'out', stType: 'BOOL', default: '', label: 'Closed tag', group: 'Comms', desc: 'True while the breaker is on.' },
    tripTag: { type: 'tag', dir: 'in', stType: 'BOOL', default: '', label: 'Trip tag', group: 'Comms', desc: 'The program sets this TRUE to throw the breaker open.' },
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
