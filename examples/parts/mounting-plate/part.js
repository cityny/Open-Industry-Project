// Mounting Plate - a flat plate that stands on the floor on two feet, or hangs on a wall (aimed at a wall it seats back-first, like any Panel
// part). Push buttons, pilot lights, selectors and the HMI mount on its face. Width and height are params. Generic shapes drawn for this
// project. This is the part's source. npm run build-parts writes behavior.ts and rig.json beside it.

import { hex } from '../_shared/panelGear.js'

const PLATE = hex(0xb9bcc0)
const FOOT = hex(0x8d9399)
const T = 0.012

definePart({
  manifest: { id: 'oip.mounting-plate', name: 'Mounting Plate', category: 'Panel' },
  params: {
    width: { type: 'number', default: 0.5, min: 0.15, max: 1.6, step: 0.05, label: 'Width (m)', desc: 'Across the plate.' },
    height: { type: 'number', default: 0.4, min: 0.15, max: 1.6, step: 0.05, label: 'Height (m)', desc: 'Up the plate.' },
    color: { type: 'color', default: '#b9bcc0', label: 'Colour', group: 'Face', desc: 'The paint of the plate.' },
  },
  rig(p) {
    return {
      links: [
        { name: 'plate', shape: { kind: 'box', size: [p.width, p.height, T] }, offset: [0, p.height / 2, T / 2], color: PLATE, colorParam: 'color' },
        { name: 'footL', shape: { kind: 'box', size: [0.04, 0.03, 0.12] }, offset: [-p.width / 2 + 0.05, 0.015, 0.06], color: FOOT, collision: 'none' },
        { name: 'footR', shape: { kind: 'box', size: [0.04, 0.03, 0.12] }, offset: [p.width / 2 - 0.05, 0.015, 0.06], color: FOOT, collision: 'none' },
      ],
      joints: [],
      bounds: { length: p.width, width: 0.12, top: p.height },
    }
  },
  step() {},
})
