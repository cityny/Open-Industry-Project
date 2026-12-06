// Contactor - a power relay with a coil and a main contact. The coil tag energises it: the armature pulls in, the
// coil lamp lights, and the contact tag reads true. Drop-out has a short delay, like the real thing. Use holds it
// in by hand when no program drives the coil, as a manual test.
// Generic shapes drawn for this project (boxes, cylinders, labels); no maker's housing is copied.
// This is the part's source. npm run build-parts writes behavior.ts and rig.json beside it.

import { box, shell, hex, GRAY, DARK } from '../_shared/panelGear.js'

const PULL_S = 0.04 // pull-in time
const DROP_S = 0.06 // drop-out time
let pulled = 0 // 0..1 armature position
let held = false

definePart({
  manifest: { id: 'oip.contactor', name: 'Contactor', category: 'Panel' },
  interactive: true,
  lamps: ['coil'],
  joints: ['armature'],
  params: {
    text: { type: 'string', default: 'K1', label: 'Name plate', group: 'Face', desc: 'The device tag printed on the front.' },
    coilTag: { type: 'tag', dir: 'in', stType: 'BOOL', default: '', label: 'Coil tag', group: 'Comms', desc: 'The program sets this TRUE to energise the coil.' },
    tag: { type: 'tag', dir: 'out', stType: 'BOOL', default: '', label: 'Contact tag', group: 'Comms', desc: 'True while the main contact is closed.' },
  },
  rig() {
    return {
      links: [
        box('body', [0.045, 0.08, 0.07], [0, 0.04, 0.035], GRAY),
        box('top', [0.037, 0.012, 0.012], [0, 0.086, 0.04], DARK),
        box('bottom', [0.037, 0.012, 0.012], [0, -0.006, 0.04], DARK),
        { name: 'slide', shape: { kind: 'frame' }, offset: [0, 0.04, 0.071] },
        box('armature', [0.03, 0.022, 0.006], [0, 0, 0.003], hex(0xb0b4ba), { parent: 'slide' }),
        { name: 'coil', shape: { kind: 'box', size: [0.008, 0.008, 0.004] }, offset: [0.014, 0.065, 0.0715], collision: 'none', lamps: [{ emissive: hex(0x35e06a), offColor: hex(0x0f2a18) }] },
        { name: 'plate', shape: { kind: 'label', textParam: 'text', size: [0.03, 0.012] }, offset: [-0.004, 0.065, 0.0715], collision: 'none' },
        shell([0.045, 0.092, 0.07], [0, 0.04, 0.035]),
      ],
      joints: [{ name: 'armature', link: 'slide', type: 'prismatic', axis: [0, 0, 1], min: -0.006, max: 0 }],
      bounds: { length: 0.045, width: 0.07, top: 0.092 },
    }
  },
  init() {
    pulled = 0
    held = false
  },
  step(ctx) {
    if (ctx.used()) held = !held
    const coil = ctx.params.coilTag && ctx.tagDriven(ctx.params.coilTag) ? ctx.readTag(ctx.params.coilTag) : held
    const target = coil ? 1 : 0
    const rate = ctx.dt / (coil ? PULL_S : DROP_S)
    pulled = Math.abs(target - pulled) <= rate ? target : pulled + Math.sign(target - pulled) * rate
    ctx.joints.armature = -0.006 * pulled
    ctx.lamps.coil = coil
    if (ctx.params.tag) ctx.writeTag(ctx.params.tag, pulled >= 1)
  },
})
