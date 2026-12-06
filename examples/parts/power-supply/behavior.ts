// Power Supply - a 24 V DC supply with an OK lamp. Use switches the mains by hand; the output tag reads true while
// the supply is up, so a program can watch for a lost supply. The Fault param drops the output.
// Generic shapes drawn for this project (boxes, cylinders, labels); no maker's housing is copied.
// This is the part's source. npm run build-parts writes behavior.ts and rig.json beside it.

let on = true

definePart({
  interactive: true,
  lamps: ['ok'],
  params: {
    startOn: { type: 'boolean', default: true, label: 'Starts on', group: 'Start state', desc: 'The supply starts powered.' },
    fault: { type: 'boolean', default: false, label: 'Fault', group: 'Start state', desc: 'The output is down: the OK lamp is dark and the tag reads false.' },
    text: { type: 'string', default: '24 V DC', label: 'Name plate', group: 'Face', desc: 'The label on the front.' },
    tag: { type: 'tag', dir: 'out', stType: 'BOOL', default: '', label: 'Output OK tag', group: 'Comms', desc: 'True while the 24 V output is up.' },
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
