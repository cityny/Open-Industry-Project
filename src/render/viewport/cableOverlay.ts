// The cables between connected parts and the controller (docs/fork-design.md): polylines drawn in the overlay pass, so they read
// over the machines they run between. The editor decides which parts are connected and hands over the paths; this draws them.
// One LineSegments in a persistent root, rebuilt when the cables change, its old geometry retired the way every other is.

import { BufferAttribute, BufferGeometry, Color, Group, LineBasicMaterial, LineSegments } from 'three'
import type { CableView } from '../api'
import { OVERLAY_LAYER } from '../env'
import { retireGeometry } from '../gpuRetire'

const RENDER_ORDER = 994

export class CableOverlay {
  /** in the scene for the view's lifetime; visible while there are cables */
  readonly root = new Group()
  private readonly mat = new LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, depthTest: false, depthWrite: false })
  private lines: LineSegments | null = null
  private key = ''

  constructor() {
    this.root.visible = false
    this.root.matrixAutoUpdate = false
  }

  /** Draw these cables (none clears). True when what is drawn changed. */
  set(cables: readonly CableView[]): boolean {
    const key = JSON.stringify(cables)
    if (key === this.key) return false
    this.key = key
    if (this.lines) {
      this.root.remove(this.lines)
      retireGeometry(this.lines.geometry)
      this.lines = null
    }
    const segments = cables.reduce((n, c) => n + Math.max(0, c.points.length - 1), 0)
    if (segments === 0) {
      this.root.visible = false
      return true
    }
    const position = new Float32Array(segments * 6)
    const color = new Float32Array(segments * 6)
    const tint = new Color()
    let at = 0
    for (const c of cables) {
      tint.set(c.color)
      for (let i = 0; i + 1 < c.points.length; i++) {
        const a = c.points[i]!
        const b = c.points[i + 1]!
        position.set([a[0], a[1], a[2], b[0], b[1], b[2]], at * 6)
        color.set([tint.r, tint.g, tint.b, tint.r, tint.g, tint.b], at * 6)
        at++
      }
    }
    const geo = new BufferGeometry()
    geo.setAttribute('position', new BufferAttribute(position, 3))
    geo.setAttribute('color', new BufferAttribute(color, 3))
    const lines = new LineSegments(geo, this.mat)
    lines.layers.enable(OVERLAY_LAYER)
    lines.frustumCulled = false // the WebGPU overlay pass caches its visit list camera-independently (view.ts)
    lines.renderOrder = RENDER_ORDER
    lines.matrixAutoUpdate = false
    lines.raycast = () => {}
    this.lines = lines
    this.root.add(lines)
    this.root.visible = true
    return true
  }
}
