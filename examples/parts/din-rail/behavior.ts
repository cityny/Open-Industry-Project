// DIN Rail - the 35 mm top-hat mounting rail that panel gear clips onto. A length param; the rail is drawn as a
// base strip with two raised lips. Place it on a cabinet's mounting plate and put the CPU and modules on it.
// Generic shapes drawn for this project. This is the part's source; npm run build-parts writes the rest.

definePart({
  params: {
    length: { type: 'number', default: 0.5, min: 0.1, max: 2, step: 0.05, label: 'Length (m)', desc: 'Rail length. Cut to fit the cabinet; 0.5 m holds about six modules.' },
  },
  step() {},
})
