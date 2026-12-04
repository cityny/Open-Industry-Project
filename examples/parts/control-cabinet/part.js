// Control Cabinet - a wall or floor enclosure for panel gear, with a hinged front door. Width, height and depth are
// params; the door swings about its left edge, either by hand (Use) or from the Door open param, and a tag can
// publish whether it is open, the way a door switch does. Inside sit the back wall and an orange mounting plate,
// where the DIN rail, the CPU and the I/O modules are placed.
//
// Generic shapes drawn for this project (a sheet-metal box and a hinged leaf); it copies no maker's enclosure.
// This is the part's source. npm run build-parts writes behavior.ts and rig.json beside it.

import { box, shell, hex, GRAY, STEEL } from '../_shared/panelGear.js'

const T = 0.02 // wall thickness
const DOOR_T = 0.02
const PLATE = hex(0xe08a2e) // the mounting plate: the colour panel builders know it by
const INK = hex(0x1b1c1f)
let angle = 0 // the door's drawn angle, radians, 0 shut
let openState = false // where the door is heading

definePart({
  manifest: { id: 'oip.control-cabinet', name: 'Control Cabinet', category: 'Panel' },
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
  rig(p) {
    const W = p.width, H = p.height, D = p.depth
    const wall = (name, size, offset) => box(name, size, offset, GRAY, { colorParam: 'color' })
    return {
      links: [
        wall('back', [W, H, T], [0, H / 2, -D / 2 + T / 2]),
        wall('left', [T, H, D - T], [-W / 2 + T / 2, H / 2, T / 2]),
        wall('right', [T, H, D - T], [W / 2 - T / 2, H / 2, T / 2]),
        wall('top', [W - 2 * T, T, D - T], [0, H - T / 2, T / 2]),
        wall('bottom', [W - 2 * T, T, D - T], [0, T / 2, T / 2]),
        box('plate', [W - 2 * T - 0.04, H - 2 * T - 0.04, 0.004], [0, H / 2, -D / 2 + T + 0.002], PLATE),
        { name: 'hinge', shape: { kind: 'frame' }, offset: [-W / 2, 0, D / 2] },
        box('door', [W, H, DOOR_T], [W / 2, H / 2, -DOOR_T / 2], GRAY, { parent: 'hinge', colorParam: 'color' }),
        box('handle', [0.03, 0.14, 0.025], [W - 0.07, H / 2, DOOR_T / 2 + 0.0125], STEEL, { parent: 'hinge' }),
        { name: 'plate-label', parent: 'hinge', shape: { kind: 'label', textParam: 'text', size: [0.2, 0.05] }, offset: [W / 2, H - 0.12, 0.001], collision: 'none' },
        shell([W, H, D], [0, H / 2, 0]),
      ],
      joints: [{ name: 'hinge', link: 'hinge', type: 'revolute', axis: [0, 1, 0], min: -3, max: 0 }],
      bounds: { length: W, width: D, top: H },
    }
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
