// Keeps the drawn cables in step with the scene and the program (program/cables.ts, render/viewport/cableOverlay.ts). Cheap when
// there is no PLC CPU part in the scene, which is every scene that has not asked for cables.

import { registryRevision } from '../../core/parts/partRegistry'
import type { PartInstance } from '../../core/types'
import type { IRenderView } from '../../render/api'
import { computeCables, CPU_PACKAGE } from '../program/cables'
import type { EditorState } from '../store/store'

export class CableSync {
  parts: readonly PartInstance[] | null = null
  source = ''
  show = true
  rev = -1
  drawn = false
}

export function syncCables(cs: CableSync, view: Pick<IRenderView, 'setCables'>, s: Pick<EditorState, 'scene' | 'stProgram' | 'showCables'>): void {
  const rev = registryRevision()
  const c = cs
  if (c.parts === s.scene.parts && c.source === s.stProgram && c.show === s.showCables && c.rev === rev) return
  c.parts = s.scene.parts
  c.source = s.stProgram
  c.show = s.showCables
  c.rev = rev
  const want = s.showCables && s.scene.parts.some((p) => p.type === 'part' && p.packageId === CPU_PACKAGE)
  if (!want) {
    if (c.drawn) view.setCables([])
    c.drawn = false
    return
  }
  view.setCables(computeCables(s.scene.parts, s.stProgram))
  c.drawn = true
}
