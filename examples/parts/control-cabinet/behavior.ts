// Control Cabinet - a wall or floor enclosure for panel gear, with a hinged front door. Width, height and depth are
// params; the door swings about its left edge, either by hand (Use) or from the Door open param, and a tag can
// publish whether it is open, the way a door switch does. Inside sit the back wall and an orange mounting plate,
// where the DIN rail, the CPU and the I/O modules are placed.
//
// Generic shapes drawn for this project (a sheet-metal box and a hinged leaf); it copies no maker's enclosure.
// This is the part's source. npm run build-parts writes behavior.ts and rig.json beside it.

let angle = 0 // the door's drawn angle, radians, 0 shut
let openState = false // where the door is heading

definePart({
  interactive: true, // Use swings the door
  joints: ['hinge'],
  params: {
    width: { type: 'number', default: 0.6, min: 0.3, max: 1.6, step: 0.05, label: 'Width (m)', desc: 'Outside width of the cabinet.' },
    height: { type: 'number', default: 0.8, min: 0.3, max: 2.2, step: 0.05, label: 'Height (m)', desc: 'Outside height. A floor cabinet is about 2 m; a wall box 0.6 to 0.8 m.' },
    depth: { type: 'number', default: 0.25, min: 0.15, max: 0.8, step: 0.01, label: 'Depth (m)', desc: 'Outside depth, front to back.' },
    open: { type: 'boolean', default: false, label: 'Door open', group: 'Start state', desc: 'The door starts swung open. Use opens and closes it by hand.' },
    openAngle: { type: 'number', default: 100, min: 30, max: 170, step: 5, label: 'Open angle (°)', desc: 'How far the door swings when open.' },
    text: { type: 'string', default: 'CONTROL', label: 'Door label', group: 'Face', desc: 'The name plate on the door. Keep it short.' },
    color: { type: 'color', default: '#b9bcc0', label: 'Colour', group: 'Face', desc: 'The paint of the cabinet and its door.' },
    tag: { type: 'tag', dir: 'out', stType: 'BOOL', default: '', label: 'Door open tag', group: 'Comms', desc: 'True while the door is open, as a door switch would report. Wire it to an alarm to practise interlocks.' },
  },
  init(ctx) {
    openState = !!ctx.params.open
    angle = openState ? -(ctx.params.openAngle * Math.PI) / 180 : 0
  },
  step(ctx) {
    if (ctx.used()) openState = !openState
    const target = openState ? -(ctx.params.openAngle * Math.PI) / 180 : 0
    const stepRad = (Math.PI * ctx.dt) // about 180 deg per second
    angle = Math.abs(target - angle) <= stepRad ? target : angle + Math.sign(target - angle) * stepRad
    ctx.joints.hinge = angle
    if (ctx.params.tag) ctx.writeTag(ctx.params.tag, openState)
  },
})
