// DIN Rail - the 35 mm top-hat mounting rail that panel gear clips onto. A length param; the rail is drawn as a
// base strip with two raised lips. Place it on a cabinet's mounting plate and put the CPU and modules on it.
// Generic shapes drawn for this project. This is the part's source; npm run build-parts writes the rest.

import { box, shell, STEEL } from '../_shared/panelGear.js'

definePart({
  manifest: { id: 'oip.din-rail', name: 'DIN Rail', category: 'Panel' },
  params: {
    length: { type: 'number', default: 0.5, min: 0.1, max: 2, step: 0.05, label: 'Length (m)', desc: 'Rail length. Cut to fit the cabinet; 0.5 m holds about six modules.' },
  },
  rig(p) {
    const L = p.length
    return {
      links: [
        box('base', [L, 0.035, 0.0015], [0, 0.0175, 0.00075], STEEL),
        box('lip-top', [L, 0.0015, 0.0075], [0, 0.0335, 0.00375 + 0.0015], STEEL),
        box('lip-bottom', [L, 0.0015, 0.0075], [0, 0.0015, 0.00375 + 0.0015], STEEL),
        box('web-top', [L, 0.0075, 0.0015], [0, 0.0235, 0.0075 + 0.00075], STEEL),
        box('web-bottom', [L, 0.0075, 0.0015], [0, 0.0115, 0.0075 + 0.00075], STEEL),
        shell([L, 0.035, 0.009], [0, 0.0175, 0.0045]),
      ],
      joints: [],
      bounds: { length: L, width: 0.01, top: 0.035 },
    }
  },
  step() {},
})
