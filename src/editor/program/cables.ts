// Which cables to draw (docs/fork-design.md). The program is not an object in the scene, so the controller end of every cable is a
// PLC CPU part (oip.plc-cpu): each part that is connected to the program (a tag field naming a tag it declares) gets a cable to
// the first CPU in the scene. Cables are drawn, never solid, and follow the connection: change a tag and the cable comes or goes.
// A cable rises from the part to a run height, crosses over in x and then z, and comes down onto the CPU, so it reads as laid in a tray.

import { partFootprint } from '../../core/parts/partGeometry'
import type { PartInstance } from '../../core/types'
import type { CableView } from '../../render/api'
import { CPU_PACKAGE, lineStatus } from './lineStatus'

export { CPU_PACKAGE }
/** blue: the part sends a signal to the program; amber: the program drives the part */
const TO_PROGRAM = 0x4ea1ff
const FROM_PROGRAM = 0xffb020

/** the point a cable meets a part: just above its footprint, over its centre */
function topOf(p: PartInstance): [number, number, number] {
  const fp = partFootprint(p)
  const c = Math.cos(p.rotationY)
  const s = Math.sin(p.rotationY)
  const lx = fp.cx ?? 0
  const lz = fp.cz ?? 0
  return [p.position[0] + lx * c + lz * s, p.position[1] + fp.y1 + 0.02, p.position[2] - lx * s + lz * c]
}

export function computeCables(parts: readonly PartInstance[], source: string): CableView[] {
  const cpu = parts.find((p) => p.type === 'part' && p.packageId === CPU_PACKAGE)
  if (!cpu) return []
  const end = topOf(cpu)
  const status = lineStatus(parts, source)
  const byId = new Map(parts.map((p) => [p.id, p]))
  const cables: CableView[] = []
  let lane = 0
  for (const d of status.devices) {
    const part = byId.get(d.id)
    if (!part || part.id === cpu.id || d.state !== 'connected') continue
    const start = topOf(part)
    // a different run height per cable, so neighbours do not lie on top of one another
    const run = Math.max(start[1], end[1]) + 0.25 + 0.05 * (lane++ % 6)
    const writes = d.fields.some((f) => f.state === 'ok' && f.section === 'VAR_INPUT')
    cables.push({
      color: writes ? TO_PROGRAM : FROM_PROGRAM,
      points: [start, [start[0], run, start[2]], [end[0], run, start[2]], [end[0], run, end[2]], end],
    })
  }
  return cables
}
