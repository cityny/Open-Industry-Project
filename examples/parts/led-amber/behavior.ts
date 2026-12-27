// Indicator LED Amber - a single-colour (amber / yellow) indicator on the Stack Light's tower. One BOOL tag lights it from the PLC; with no program driving the
// tag, the Lit param is its state and Use switches it by hand. Generic shapes drawn for this project.
// This is the part's source. npm run build-parts writes behavior.ts and rig.json beside it.

// ---- from examples/parts/_shared/ledLamp.js ----
/** a 0xRRGGBB colour as linear r,g,b */

/** The tower's links: foot, stem, base, a core, one lens that is the lamp, a seam ring, cap and roof, and the hidden solid. */

/** The params every LED has: one BOOL tag the program drives, and the state it takes when no program does. */
const LED_PARAMS = {
  on: { type: 'boolean', default: false, label: 'Lit', group: 'Start state', desc: 'Lit when no program drives the tag below. Use switches it by hand.' },
  tag: { type: 'tag', dir: 'in', stType: 'BOOL', autoWhenDriven: true, default: '', label: 'LED tag (BOOL)', group: 'Comms', desc: 'The program sets this BOOL TRUE to light the LED and FALSE to put it out. While a program drives it, the program owns the light and a hand Use is refused.' },
}

/** One LED's logic: the tag lights it while a program drives the tag, otherwise the Lit param, which Use flips by hand. */
function ledStep(ctx, held) {
  const auto = ctx.tagDriven(ctx.params.tag)
  const lit = auto ? ctx.readTag(ctx.params.tag) : held
  ctx.report('on', lit)
  ctx.lamps.lamp = lit
}

let held = false

definePart({
  interactive: true,
  lamps: ['lamp'],
  params: LED_PARAMS,
  init(ctx) {
    held = !!ctx.params.on
  },
  step(ctx) {
    if (ctx.used() && !ctx.tagDriven(ctx.params.tag)) held = !held
    ledStep(ctx, held)
  },
})
