// I/O Module - an eight-channel input or output module that clips on the DIN rail beside the CPU. Each channel has
// a status lamp. One INT tag carries the channel states as a bitmask (bit 0 is the first channel), so a program
// writes an output module's bits and a sensor bank can fill an input module's. First bit picks which eight bits of
// the tag this module shows, so four modules can share one 32-bit word.
//
// Generic shapes drawn for this project. This is the part's source; npm run build-parts writes the rest.

const CH = ['ch0', 'ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6', 'ch7']

definePart({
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
  step(ctx) {
    const auto = ctx.tagDriven(ctx.params.tag)
    const word = auto ? Math.round(ctx.readNumber(ctx.params.tag)) : 0
    const bits = auto ? (word >>> ctx.params.firstBit) & 255 : Math.round(ctx.params.value) & 255
    ctx.report('value', bits)
    for (let i = 0; i < 8; i++) ctx.lamps[CH[i]] = ((bits >> i) & 1) === 1
  },
})
