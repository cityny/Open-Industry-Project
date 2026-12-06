// Motor Drive - a frequency inverter with a small display. A run tag starts it and a speed tag sets the target
// frequency (Hz); the output frequency ramps toward it, and the display shows it. A fault tag trips it. A tag
// publishes the running state. It does not turn a motor by itself: wire its tags to the conveyor's speed.
// Generic shapes drawn for this project (boxes, cylinders, labels); no maker's housing is copied.
// This is the part's source. npm run build-parts writes behavior.ts and rig.json beside it.

import { box, shell, hex, GRAY, DARK } from '../_shared/panelGear.js'

let freq = 0

definePart({
  manifest: { id: 'oip.motor-drive', name: 'Motor Drive', category: 'Panel' },
  lamps: ['run', 'fault'],
  params: {
    maxHz: { type: 'number', default: 50, min: 10, max: 120, step: 1, label: 'Maximum (Hz)', desc: 'The highest output frequency.' },
    rampS: { type: 'number', default: 2, min: 0.1, max: 30, step: 0.1, label: 'Ramp time (s)', desc: 'Seconds to go from stopped to the maximum.' },
    text: { type: 'string', default: 'DRIVE', label: 'Name plate', group: 'Face', desc: 'The label on the front.' },
    runTag: { type: 'tag', dir: 'in', stType: 'BOOL', default: '', label: 'Run tag', group: 'Comms', desc: 'The program sets this TRUE to run.' },
    speedTag: { type: 'tag', dir: 'in', stType: 'REAL', default: '', label: 'Speed tag (Hz)', group: 'Comms', desc: 'The target frequency in Hz.' },
    faultTag: { type: 'tag', dir: 'in', stType: 'BOOL', default: '', label: 'Fault tag', group: 'Comms', desc: 'TRUE trips the drive: output drops to zero and the fault lamp lights.' },
    tag: { type: 'tag', dir: 'out', stType: 'BOOL', default: '', label: 'Running tag', group: 'Comms', desc: 'True while the output frequency is above zero.' },
    freqTag: { type: 'tag', dir: 'out', stType: 'REAL', default: '', label: 'Output frequency tag (Hz)', group: 'Comms', desc: 'The present output frequency.' },
  },
  rig() {
    return {
      links: [
        box('body', [0.1, 0.2, 0.12], [0, 0.1, 0.06], GRAY),
        box('front', [0.09, 0.19, 0.004], [0, 0.1, 0.122], DARK),
        { name: 'readout', shape: { kind: 'label', textFrom: 'freq', size: [0.07, 0.025] }, offset: [0, 0.16, 0.1245], collision: 'none' },
        { name: 'plate', shape: { kind: 'label', textParam: 'text', size: [0.07, 0.02] }, offset: [0, 0.185, 0.1245], collision: 'none' },
        { name: 'run', shape: { kind: 'box', size: [0.014, 0.01, 0.004] }, offset: [-0.02, 0.12, 0.1245], collision: 'none', lamps: [{ emissive: hex(0x35e06a), offColor: hex(0x0f2a18) }] },
        { name: 'fault', shape: { kind: 'box', size: [0.014, 0.01, 0.004] }, offset: [0.02, 0.12, 0.1245], collision: 'none', lamps: [{ emissive: hex(0xff3b30), offColor: hex(0x2a0f0d) }] },
        box('terminals', [0.08, 0.016, 0.012], [0, 0.015, 0.124], hex(0x2f3338)),
        shell([0.1, 0.2, 0.12], [0, 0.1, 0.06]),
      ],
      joints: [],
      bounds: { length: 0.1, width: 0.12, top: 0.2 },
    }
  },
  init() {
    freq = 0
  },
  step(ctx) {
    const bad = ctx.params.faultTag && ctx.tagDriven(ctx.params.faultTag) ? ctx.readTag(ctx.params.faultTag) : false
    const run = ctx.params.runTag && ctx.tagDriven(ctx.params.runTag) ? ctx.readTag(ctx.params.runTag) : false
    const target = ctx.params.speedTag && ctx.tagDriven(ctx.params.speedTag) ? ctx.readNumber(ctx.params.speedTag) : ctx.params.maxHz
    const want = bad || !run ? 0 : Math.min(ctx.params.maxHz, Math.max(0, target))
    const step = (ctx.params.maxHz / ctx.params.rampS) * ctx.dt
    freq = bad ? 0 : Math.abs(want - freq) <= step ? want : freq + Math.sign(want - freq) * step
    ctx.lamps.run = freq > 0
    ctx.lamps.fault = bad
    ctx.display('freq', freq.toFixed(1) + ' Hz')
    if (ctx.params.tag) ctx.writeTag(ctx.params.tag, freq > 0)
    if (ctx.params.freqTag) ctx.writeNumber(ctx.params.freqTag, freq)
  },
})
