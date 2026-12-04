// PLC CPU - a compact controller module with three status lamps: RUN (green), STOP (amber) and ERROR (red). It is
// the controller's body in the 3D scene: wire the lamp tags to the program to see its state on the part, or set the
// start state by hand. It does not run the program itself. The controller is the PLC panel's job.
//
// Generic shapes drawn for this project; the housing copies no maker's. This is the part's source.

definePart({
  lamps: ['run', 'stop', 'error'],
  params: {
    running: { type: 'boolean', default: true, label: 'Running', group: 'Start state', desc: 'The state the lamps show when no program drives the tags below: RUN lit, or STOP lit.' },
    faulted: { type: 'boolean', default: false, label: 'Fault', group: 'Start state', desc: 'Light the ERROR lamp when no program drives the fault tag.' },
    text: { type: 'string', default: 'CPU', label: 'Name plate', group: 'Face', desc: 'The label on the front. Name the controller here.' },
    runTag: { type: 'tag', dir: 'in', stType: 'BOOL', default: '', label: 'Run lamp tag', group: 'Comms', desc: 'The program sets this TRUE while it runs. TRUE lights RUN, FALSE lights STOP.' },
    faultTag: { type: 'tag', dir: 'in', stType: 'BOOL', default: '', label: 'Fault lamp tag', group: 'Comms', desc: 'The program sets this TRUE to light the ERROR lamp.' },
  },
  step(ctx) {
    const run = ctx.params.runTag && ctx.tagDriven(ctx.params.runTag) ? ctx.readTag(ctx.params.runTag) : !!ctx.params.running
    const bad = ctx.params.faultTag && ctx.tagDriven(ctx.params.faultTag) ? ctx.readTag(ctx.params.faultTag) : !!ctx.params.faulted
    ctx.lamps.run = run && !bad
    ctx.lamps.stop = !run
    ctx.lamps.error = bad
  },
})
