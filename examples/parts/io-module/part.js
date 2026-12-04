// I/O Module - an eight-channel input or output module that clips on the DIN rail beside the CPU. Each channel has
// a status lamp. One INT tag carries the channel states as a bitmask (bit 0 is the first channel), so a program
// writes an output module's bits and a sensor bank can fill an input module's. First bit picks which eight bits of
// the tag this module shows, so four modules can share one 32-bit word.
//
// Generic shapes drawn for this project. This is the part's source; npm run build-parts writes the rest.

import { box, shell, hex, GRAY, DARK } from '../_shared/panelGear.js'

const LIT = hex(0x35e06a)
const OFF = hex(0x0f2a18)
const CH = ['ch0', 'ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6', 'ch7']

definePart({
  manifest: { id: 'oip.io-module', name: 'I/O Module', category: 'Panel' },
  lamps: CH,
  params: {
    kind: {
      type: 'enum', default: 'DI', label: 'Kind',
      desc: 'Which signals the module carries: digital input, digital output. The name plate shows it. The lamps show the tag either way.',
      options: [{ value: 'DI', label: 'Digital input' }, { value: 'DO', label: 'Digital output' }],
    },
    firstBit: { type: 'number', default: 0, min: 0, max: 24, step: 8, label: 'First bit', desc: 'Which eight bits of the tag this module shows: 0 is bits 0-7, 8 is bits 8-15, and so on.' },
    value: { type: 'number', bits: 8, default: 0, min: 0, max: 255, step: 1, label: 'Lit channels', group: 'Start state', desc: 'Which lamps are lit when no program drives the tag. One box per channel.' },
    text: { type: 'string', default: 'DI 8', label: 'Name plate', group: 'Face', desc: 'The label on the front.' },
    tag: { type: 'tag', dir: 'in', stType: 'DINT', autoWhenDriven: true, setpointFor: 'value', default: '', label: 'Channel bits tag', group: 'Comms', desc: 'The word whose bits the lamps show. While a program drives it, it owns the lamps.' },
  },
  rig() {
    return {
      links: [
        box('body', [0.045, 0.14, 0.06], [0, 0.07, 0.03], GRAY),
        box('front', [0.04, 0.12, 0.004], [0, 0.07, 0.062], DARK),
        box('terminals', [0.036, 0.018, 0.008], [0, 0.012, 0.064], hex(0x2f3338)),
        { name: 'ch0', shape: { kind: 'box', size: [0.008, 0.006, 0.004] }, offset: [-0.011, 0.115, 0.0545], collision: 'none', lamps: [{ emissive: LIT, offColor: OFF }] },
        { name: 'ch1', shape: { kind: 'box', size: [0.008, 0.006, 0.004] }, offset: [-0.011, 0.103, 0.0545], collision: 'none', lamps: [{ emissive: LIT, offColor: OFF }] },
        { name: 'ch2', shape: { kind: 'box', size: [0.008, 0.006, 0.004] }, offset: [-0.011, 0.091, 0.0545], collision: 'none', lamps: [{ emissive: LIT, offColor: OFF }] },
        { name: 'ch3', shape: { kind: 'box', size: [0.008, 0.006, 0.004] }, offset: [-0.011, 0.079, 0.0545], collision: 'none', lamps: [{ emissive: LIT, offColor: OFF }] },
        { name: 'ch4', shape: { kind: 'box', size: [0.008, 0.006, 0.004] }, offset: [0.011, 0.115, 0.0545], collision: 'none', lamps: [{ emissive: LIT, offColor: OFF }] },
        { name: 'ch5', shape: { kind: 'box', size: [0.008, 0.006, 0.004] }, offset: [0.011, 0.103, 0.0545], collision: 'none', lamps: [{ emissive: LIT, offColor: OFF }] },
        { name: 'ch6', shape: { kind: 'box', size: [0.008, 0.006, 0.004] }, offset: [0.011, 0.091, 0.0545], collision: 'none', lamps: [{ emissive: LIT, offColor: OFF }] },
        { name: 'ch7', shape: { kind: 'box', size: [0.008, 0.006, 0.004] }, offset: [0.011, 0.079, 0.0545], collision: 'none', lamps: [{ emissive: LIT, offColor: OFF }] },
        { name: 'plate', shape: { kind: 'label', textParam: 'text', size: [0.036, 0.016] }, offset: [0, 0.04, 0.0645], collision: 'none' },
        shell([0.045, 0.14, 0.06], [0, 0.07, 0.03]),
      ],
      joints: [],
      bounds: { length: 0.045, width: 0.06, top: 0.14 },
    }
  },
  step(ctx) {
    const auto = ctx.tagDriven(ctx.params.tag)
    const word = auto ? Math.round(ctx.readNumber(ctx.params.tag)) : 0
    const bits = auto ? (word >>> ctx.params.firstBit) & 255 : Math.round(ctx.params.value) & 255
    ctx.report('value', bits)
    for (let i = 0; i < 8; i++) ctx.lamps[CH[i]] = ((bits >> i) & 1) === 1
  },
})
