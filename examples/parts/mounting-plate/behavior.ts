// Mounting Plate - a flat plate that stands on the floor on two feet, or hangs on a wall (aimed at a wall it seats back-first, like any Panel
// part). Push buttons, pilot lights, selectors and the HMI mount on its face. Width and height are params. Generic shapes drawn for this
// project. This is the part's source. npm run build-parts writes behavior.ts and rig.json beside it.

definePart({
  params: {
    width: { type: 'number', default: 0.5, min: 0.15, max: 1.6, step: 0.05, label: 'Width (m)', desc: 'Across the plate.' },
    height: { type: 'number', default: 0.4, min: 0.15, max: 1.6, step: 0.05, label: 'Height (m)', desc: 'Up the plate.' },
    color: { type: 'color', default: '#b9bcc0', label: 'Colour', group: 'Face', desc: 'The paint of the plate.' },
  },
  step() {},
})
