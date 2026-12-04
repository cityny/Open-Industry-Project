// Pilot Light - a panel indicator lamp (a 22 mm round lens in a short housing). A PLC bool lights it; with Flash on
// it blinks at about 1 Hz, driven by sim time, so a paused sim holds its state. Colour is a param. Use runs a
// lamp test by hand. Generic shapes drawn for this project. This is the part's source.

const test = { left: 0 }

definePart({
  interactive: true,
  lamps: ['lens'],
  params: {
    color: { type: 'color', default: '#2fd45a', label: 'Lens colour', group: 'Face', desc: 'The lens: green for run, red for fault, amber for warning.' },
    on: { type: 'boolean', default: false, label: 'Lit', group: 'Start state', desc: 'Lit when no program drives the tag below.' },
    flash: { type: 'boolean', default: false, label: 'Flash', desc: 'Blink about once a second while lit.' },
    tag: { type: 'tag', dir: 'in', stType: 'BOOL', default: '', label: 'Lamp tag', group: 'Comms', desc: 'The program sets this TRUE to light the lamp.' },
  },
  step(ctx) {
    if (ctx.used()) test.left = 0.5
    test.left = Math.max(0, test.left - ctx.dt)
    const lit = ctx.params.tag && ctx.tagDriven(ctx.params.tag) ? ctx.readTag(ctx.params.tag) : !!ctx.params.on
    const blink = !ctx.params.flash || Math.floor(ctx.simTime * 2) % 2 === 0
    ctx.lamps.lens = test.left > 0 || (lit && blink)
  },
})
