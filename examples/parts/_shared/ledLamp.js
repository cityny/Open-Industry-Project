// Shared by the single-colour indicator LEDs (led-red, led-green, led-amber): the Stack Light's tower with one lens tier. The part files
// give the lens colour; the housing, the rig and the lamp logic are here. One BOOL tag lights the lens.
// Generic shapes drawn for this project, after the Stack Light's.

const ledF4 = (n) => +n.toFixed(4)
const ledS2L = (c) => ledF4(c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4))
/** a 0xRRGGBB colour as linear r,g,b */
export const ledHex = (v) => [ledS2L(((v >> 16) & 255) / 255), ledS2L(((v >> 8) & 255) / 255), ledS2L((v & 255) / 255)]

const LED_HOUSING = ledHex(0x17181b)
const LED_R = 0.035
const LED_STAND = 0.1
const LED_BASE = 0.025
const LED_SEG = 0.05
const LED_TOP = 0.014
const LED_DOME = 0.012
const LED_FOOT_H = 0.012
const LED_FOOT_R = 0.05
const ledCyl = (radius, height) => ({ kind: 'cylinder', radius, height })
const ledMix = (hue, off) => hue.map((c, k) => ledF4(0.13 + (c - 0.13) * off))

/** The tower's links: foot, stem, base, a core, one lens that is the lamp, a seam ring, cap and roof, and the hidden solid. */
export function ledLinks(hue) {
  const lensBottom = LED_STAND + LED_BASE
  const stackTop = lensBottom + LED_SEG
  const towerH = stackTop + LED_TOP
  return [
    { name: 'foot', shape: ledCyl(LED_FOOT_R, LED_FOOT_H), offset: [0, LED_FOOT_H / 2, 0], color: LED_HOUSING, collision: 'none' },
    { name: 'stem', shape: ledCyl(0.013, LED_STAND - LED_FOOT_H), offset: [0, LED_FOOT_H + (LED_STAND - LED_FOOT_H) / 2, 0], color: LED_HOUSING, collision: 'none' },
    { name: 'base', shape: ledCyl(LED_R, LED_BASE), offset: [0, ledF4(LED_STAND + LED_BASE / 2), 0], color: LED_HOUSING, collision: 'none' },
    { name: 'core', shape: ledCyl(LED_R - 0.006, LED_SEG), offset: [0, lensBottom + LED_SEG / 2, 0], color: [0.792, 0.819, 0.933], collision: 'none' },
    { name: 'lamp', shape: ledCyl(LED_R, LED_SEG), offset: [0, ledF4(lensBottom + LED_SEG / 2), 0], collision: 'none', lamps: [{ emissive: hue, offColor: ledMix(hue, 0.35), opacity: ledF4(235 / 255) }] },
    { name: 'ring', shape: ledCyl(LED_R + 0.0015, 0.006), offset: [0, lensBottom, 0], color: LED_HOUSING, collision: 'none' },
    { name: 'ringTop', shape: ledCyl(LED_R + 0.0015, 0.006), offset: [0, stackTop, 0], color: LED_HOUSING, collision: 'none' },
    { name: 'cap', shape: ledCyl(LED_R * 0.9, LED_TOP), offset: [0, stackTop + LED_TOP / 2, 0], color: LED_HOUSING, collision: 'none' },
    { name: 'dome', shape: { kind: 'cone', radius: ledF4(LED_R * 0.9), height: LED_DOME }, offset: [0, stackTop + LED_TOP + LED_DOME / 2, 0], color: LED_HOUSING, collision: 'none' },
    { name: 'shell', shape: { kind: 'box', size: [2 * (LED_R + 0.0015), towerH, 2 * (LED_R + 0.0015)] }, offset: [0, towerH / 2, 0], hidden: true },
  ]
}

export const LED_BOUNDS = { length: 0.1, width: 0.1, top: LED_STAND + LED_BASE + LED_SEG + LED_TOP }

/** The params every LED has: one BOOL tag the program drives, and the state it takes when no program does. */
export const LED_PARAMS = {
  on: { type: 'boolean', default: false, label: 'Lit', group: 'Start state', desc: 'Lit when no program drives the tag below. Use switches it by hand.' },
  tag: { type: 'tag', dir: 'in', stType: 'BOOL', autoWhenDriven: true, default: '', label: 'LED tag (BOOL)', group: 'Comms', desc: 'The program sets this BOOL TRUE to light the LED and FALSE to put it out. While a program drives it, the program owns the light and a hand Use is refused.' },
}

/** One LED's logic: the tag lights it while a program drives the tag, otherwise the Lit param, which Use flips by hand. */
export function ledStep(ctx, held) {
  const auto = ctx.tagDriven(ctx.params.tag)
  const lit = auto ? ctx.readTag(ctx.params.tag) : held
  ctx.report('on', lit)
  ctx.lamps.lamp = lit
}
