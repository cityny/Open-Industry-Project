// Shared bits for the control-panel parts (cabinet, rail, CPU, I/O module, pilot light, HMI): a colour helper and a
// box link. Generic equipment shapes drawn for this project; they copy no maker's housing.

const f4 = (n) => +n.toFixed(4)
const s2l = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4))

/** A 0xRRGGBB colour as the linear r,g,b a rig link takes. */
export const hex = (v) => [f4(s2l(((v >> 16) & 255) / 255)), f4(s2l(((v >> 8) & 255) / 255)), f4(s2l((v & 255) / 255))]

/** A drawn-only box link (never solid; a part gives itself one hidden shell for collision). */
export const box = (name, size, offset, color, extra) => Object.assign({ name, shape: { kind: 'box', size }, offset, color, collision: 'none' }, extra || {})

/** The one hidden solid a part stands on: invisible, but it keeps the part from being walked through. */
export const shell = (size, offset) => ({ name: 'shell', shape: { kind: 'box', size }, offset, hidden: true })

export const GRAY = hex(0xb9bcc0)
export const DARK = hex(0x25272b)
export const STEEL = hex(0x8d9399)
