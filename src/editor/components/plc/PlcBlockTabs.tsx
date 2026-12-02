// The tabs of the blocks opened in the PLC panel. The panel shows one block at a time (one CodeMirror document over the
// whole program), so a tab is only a way back to a block: it holds nothing of its own, and a block that is deleted or
// renamed away drops out of the strip. Tabs are kept by the block's kind and label.
import { useEffect, useMemo, useState } from 'react'
import type { ReactElement } from 'react'
import type { StBlock } from '../../../plc'
import { blockLabel, languageOf } from '../../program/plcOrganizer'
import type { LadderMarks } from '../../program/ladderMarks'
import { defineMessages, t } from '../../../core/i18n'
import { CloseIcon } from './plcIcons'

const M = defineMessages('plcBlockTabs', {
  label: 'Open blocks',
  topLevel: 'Top-level code',
  close: 'Close {name}',
  open: 'Open {name}',
})

export interface PlcBlockTabsProps {
  blocks: readonly StBlock[]
  typeNames: ReadonlyMap<number, readonly string[]>
  marks: LadderMarks
  /** the block on screen, or -1 */
  activeBlock: number
  onOpen: (index: number) => void
}

/** POUs carry a language tag; the top-level code, data types and globals do not. */
function hasLanguage(b: StBlock | undefined): boolean {
  return b !== undefined && b.name !== '' && (b.kind === 'program' || b.kind === 'functionBlock' || b.kind === 'function')
}

interface Tab {
  key: string
  index: number
  name: string
  lang: string
  ladder: boolean
}

export function PlcBlockTabs({ blocks, typeNames, marks, activeBlock, onOpen }: PlcBlockTabsProps): ReactElement | null {
  const all = useMemo<Tab[]>(
    () =>
      blocks.map((b, i) => {
        const lang = languageOf(marks, i)
        const name = b.kind === 'program' && b.name === '' ? t(M.topLevel) : blockLabel(b, i, blocks as StBlock[], typeNames.get(i))
        return { key: `${b.kind}:${name}`, index: i, name, lang, ladder: lang === 'LD' }
      }),
    [blocks, typeNames, marks],
  )
  const [openKeys, setOpenKeys] = useState<string[]>([])
  const active = activeBlock >= 0 ? all[activeBlock] : undefined

  // a block that is opened by any means (a click in the tree, a jump from a call) gets its tab
  useEffect(() => {
    if (active && !openKeys.includes(active.key)) setOpenKeys((was) => [...was, active.key])
  }, [active, openKeys])

  const shown = openKeys.map((k) => all.find((x) => x.key === k)).filter((x): x is Tab => x !== undefined)
  if (shown.length === 0) return null

  const close = (tab: Tab): void => {
    const at = shown.indexOf(tab)
    const next = shown[at + 1] ?? shown[at - 1]
    setOpenKeys((was) => was.filter((k) => k !== tab.key))
    if (active?.key === tab.key && next) onOpen(next.index)
  }

  return (
    <div className="plc-tabs" role="tablist" aria-label={t(M.label)} data-testid="plc-tabs">
      {shown.map((tab) => {
        const on = tab.key === active?.key
        return (
          <div key={tab.key} className={`plc-tab${on ? ' active' : ''}`} role="presentation">
            <button type="button" role="tab" aria-selected={on} className="plc-tab-main" data-testid="plc-tab" title={t(M.open, { name: tab.name })} onClick={() => onOpen(tab.index)}>
              <span className="plc-tab-name">{tab.name}</span>
              {hasLanguage(blocks[tab.index]) ? <span className={`org-lang${tab.ladder ? ' ld' : ''}`}>{tab.lang}</span> : null}
            </button>
            <button type="button" className="plc-tab-close" data-testid="plc-tab-close" aria-label={t(M.close, { name: tab.name })} title={t(M.close, { name: tab.name })} onClick={() => close(tab)}>
              <CloseIcon />
            </button>
          </div>
        )
      })}
    </div>
  )
}
