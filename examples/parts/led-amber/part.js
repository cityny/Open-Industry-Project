// Indicator LED Amber - a single-colour (amber / yellow) indicator on the Stack Light's tower. One BOOL tag lights it from the PLC; with no program driving the
// tag, the Lit param is its state and Use switches it by hand. Generic shapes drawn for this project.
// This is the part's source. npm run build-parts writes behavior.ts and rig.json beside it.

import { ledHex, ledLinks, ledStep, LED_BOUNDS, LED_PARAMS } from '../_shared/ledLamp.js'

const HUE = ledHex(0xf2bd0f)
let held = false

definePart({
  manifest: { id: 'oip.led-amber', name: 'Indicator LED Amber', category: 'Devices' },
  interactive: true,
  lamps: ['lamp'],
  params: LED_PARAMS,
  rig() {
    return { links: ledLinks(HUE), joints: [], bounds: LED_BOUNDS }
  },
  init(ctx) {
    held = !!ctx.params.on
  },
  step(ctx) {
    if (ctx.used() && !ctx.tagDriven(ctx.params.tag)) held = !held
    ledStep(ctx, held)
  },
})
