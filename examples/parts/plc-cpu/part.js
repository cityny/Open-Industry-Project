// PLC CPU - a compact controller module with three status lamps: RUN (green), STOP (amber) and ERROR (red). It is
// the controller's body in the 3D scene: wire the lamp tags to the program to see its state on the part, or set the
// start state by hand. It does not run the program itself. The controller is the PLC panel's job.
//
// Generic shapes drawn for this project; the housing copies no maker's. This is the part's source.

import { box, shell, hex, GRAY, DARK } from '../_shared/panelGear.js'

const GREEN = hex(0x2fd45a)
const AMBER = hex(0xffb020)
const RED = hex(0xff3b30)
const dim = (c) => c.map((v) => +(v * 0.18).toFixed(4))

definePart({
  manifest: { id: 'oip.plc-cpu', name: 'PLC CPU', category: 'Panel' },
  lamps: ['run', 'stop', 'error'],
  params: {
    running: { type: 'boolean', default: true, label: 'Running', group: 'Start state', desc: 'The state the lamps show when no program drives the tags below: RUN lit, or STOP lit.' },
    faulted: { type: 'boolean', default: false, label: 'Fault', group: 'Start state', desc: 'Light the ERROR lamp when no program drives the fault tag.' },
    text: { type: 'string', default: 'CPU', label: 'Name plate', group: 'Face', desc: 'The label on the front. Name the controller here.' },
    runTag: { type: 'tag', dir: 'in', stType: 'BOOL', default: '', label: 'Run lamp tag', group: 'Comms', desc: 'The program sets this TRUE while it runs. TRUE lights RUN, FALSE lights STOP.' },
    faultTag: { type: 'tag', dir: 'in', stType: 'BOOL', default: '', label: 'Fault lamp tag', group: 'Comms', desc: 'The program sets this TRUE to light the ERROR lamp.' },
  },
  rig() {
    return {
      links: [
        box('body', [0.09, 0.14, 0.07], [0, 0.07, 0.035], GRAY),
        box('front', [0.08, 0.12, 0.004], [0, 0.07, 0.072], DARK),
        box('port', [0.03, 0.016, 0.004], [0, 0.018, 0.075], hex(0x3a3d42)),
        { name: 'run', shape: { kind: 'box', size: [0.012, 0.008, 0.004] }, offset: [-0.025, 0.12, 0.076], collision: 'none', lamps: [{ emissive: GREEN, offColor: dim(GREEN) }] },
        { name: 'stop', shape: { kind: 'box', size: [0.012, 0.008, 0.004] }, offset: [0, 0.12, 0.076], collision: 'none', lamps: [{ emissive: AMBER, offColor: dim(AMBER) }] },
        { name: 'error', shape: { kind: 'box', size: [0.012, 0.008, 0.004] }, offset: [0.025, 0.12, 0.076], collision: 'none', lamps: [{ emissive: RED, offColor: dim(RED) }] },
        { name: 'plate', shape: { kind: 'label', textParam: 'text', size: [0.06, 0.02] }, offset: [0, 0.095, 0.0745], collision: 'none' },
        shell([0.09, 0.14, 0.07], [0, 0.07, 0.035]),
      ],
      joints: [],
      bounds: { length: 0.09, width: 0.07, top: 0.14 },
    }
  },
  step(ctx) {
    const run = ctx.params.runTag && ctx.tagDriven(ctx.params.runTag) ? ctx.readTag(ctx.params.runTag) : !!ctx.params.running
    const bad = ctx.params.faultTag && ctx.tagDriven(ctx.params.faultTag) ? ctx.readTag(ctx.params.faultTag) : !!ctx.params.faulted
    ctx.lamps.run = run && !bad
    ctx.lamps.stop = !run
    ctx.lamps.error = bad
  },
})
