// Mounting Bracket - an L bracket for a wall or a cabinet side: a back plate that sits flat on the surface and a shelf that sticks out
// from the top of it. A light, a sensor or a small device sits on the shelf. Aimed at a wall it seats back-first (Panel parts do).
// Width, height and shelf depth are params. Generic shapes drawn for this project.
// This is the part's source. npm run build-parts writes behavior.ts and rig.json beside it.

import { hex, STEEL } from '../_shared/panelGear.js'

const T = 0.006

definePart({
  manifest: { id: 'oip.mounting-bracket', name: 'Mounting Bracket', category: 'Panel' },
  params: {
    width: { type: 'number', default: 0.12, min: 0.05, max: 0.6, step: 0.01, label: 'Width (m)', desc: 'Across the wall.' },
    height: { type: 'number', default: 0.15, min: 0.06, max: 0.6, step: 0.01, label: 'Back plate height (m)', desc: 'How tall the plate against the wall is.' },
    depth: { type: 'number', default: 0.12, min: 0.05, max: 0.6, step: 0.01, label: 'Shelf depth (m)', desc: 'How far the shelf sticks out from the wall.' },
    color: { type: 'color', default: '#8d9399', label: 'Colour', group: 'Face', desc: 'The paint of the bracket.' },
  },
  rig(p) {
    return {
      links: [
        { name: 'back', shape: { kind: 'box', size: [p.width, p.height, T] }, offset: [0, p.height / 2, T / 2], color: STEEL, colorParam: 'color' },
        { name: 'shelf', shape: { kind: 'box', size: [p.width, T, p.depth] }, offset: [0, p.height - T / 2, p.depth / 2], color: STEEL, colorParam: 'color' },
        { name: 'rib', shape: { kind: 'box', size: [T, p.height * 0.6, p.depth * 0.6] }, offset: [0, p.height * 0.7, p.depth * 0.3 + T], color: STEEL, colorParam: 'color', collision: 'none' },
      ],
      joints: [],
      bounds: { length: p.width, width: p.depth, top: p.height },
    }
  },
  step() {},
})
