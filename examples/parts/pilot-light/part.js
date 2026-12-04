// Pilot Light - a panel indicator lamp (a 22 mm round lens in a short housing). A PLC bool lights it; with Flash on
// it blinks at about 1 Hz, driven by sim time, so a paused sim holds its state. Colour is a param. Use runs a
// lamp test by hand. Generic shapes drawn for this project. This is the part's source.

import { shell, hex, DARK, STEEL } from '../_shared/panelGear.js'

const test = { left: 0 }

definePart({
  manifest: { id: 'oip.pilot-light', name: 'Pilot Light', category: 'Panel' },
  interactive: true,
  lamps: ['lens'],
  params: {
    color: { type: 'color', default: '#2fd45a', label: 'Lens colour', group: 'Face', desc: 'The lens: green for run, red for fault, amber for warning.' },
    on: { type: 'boolean', default: false, label: 'Lit', group: 'Start state', desc: 'Lit when no program drives the tag below.' },
    flash: { type: 'boolean', default: false, label: 'Flash', desc: 'Blink about once a second while lit.' },
    tag: { type: 'tag', dir: 'in', stType: 'BOOL', default: '', label: 'Lamp tag', group: 'Comms', desc: 'The program sets this TRUE to light the lamp.' },
  },
  rig() {
    return {
      links: [
        { name: 'ring', shape: { kind: 'cylinder', radius: 0.0165, height: 0.012 }, offset: [0, 0.036, 0], color: STEEL, collision: 'none' },
        { name: 'body', shape: { kind: 'cylinder', radius: 0.013, height: 0.03 }, offset: [0, 0.015, 0], color: DARK, collision: 'none' },
        { name: 'lens', shape: { kind: 'cylinder', radius: 0.0125, height: 0.01 }, offset: [0, 0.045, 0], collision: 'none', colorParam: 'color', lamps: [{ emissive: hex(0x2fd45a), opacity: 0.92 }] },
        shell([0.033, 0.05, 0.033], [0, 0.025, 0]),
      ],
      joints: [],
      bounds: { length: 0.033, width: 0.033, top: 0.05 },
    }
  },
  step(ctx) {
    if (ctx.used()) test.left = 0.5
    test.left = Math.max(0, test.left - ctx.dt)
    const lit = ctx.params.tag && ctx.tagDriven(ctx.params.tag) ? ctx.readTag(ctx.params.tag) : !!ctx.params.on
    const blink = !ctx.params.flash || Math.floor(ctx.simTime * 2) % 2 === 0
    ctx.lamps.lens = test.left > 0 || (lit && blink)
  },
})
