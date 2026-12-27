// Support Post - a floor-standing pole on a square base plate, with a flat cap plate on top. Height, pole diameter and base size are params.
// It is a solid host: a light, a sensor or a box can be set on its cap plate or mounted on its side. Generic shapes drawn for this project.
// This is the part's source. npm run build-parts writes behavior.ts and rig.json beside it.

definePart({
  params: {
    height: { type: 'number', default: 1, min: 0.2, max: 4, step: 0.05, label: 'Height (m)', desc: 'Floor to the top of the cap plate.' },
    diameter: { type: 'number', default: 0.06, min: 0.03, max: 0.3, step: 0.005, label: 'Pole diameter (m)', desc: 'Outside diameter of the pole.' },
    base: { type: 'number', default: 0.2, min: 0.1, max: 0.6, step: 0.01, label: 'Base plate (m)', desc: 'Side of the square base plate.' },
    color: { type: 'color', default: '#8d9399', label: 'Colour', group: 'Face', desc: 'The paint of the post.' },
  },
  step() {},
})
