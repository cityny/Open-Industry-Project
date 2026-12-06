import { useEffect, useMemo, useState } from 'react'
import { versionedAssetUrl } from '../../core/assetVersions'
import { defineMessages, t } from '../../core/i18n'
import { packageThumbFile } from '../../core/parts/partPackage'
import { categoryOrder, packageCategory, sameCategory } from '../../core/parts/partCategory'
import type { PartPackage } from '../../core/parts/partPackage'
import type { EditorState, EditorStore } from '../store/store'

const M = defineMessages('pilotBuildHud', {
  walk: 'Move',
  use: 'Use, or place the held part',
  build: 'Build mode',
  inventory: 'Inventory',
  turn: 'Turn the part',
  wheel: 'Turn it in small steps',
  move: 'Move what you look at (or hold the click on it)',
  editPart: 'Edit its settings',
  wire: 'Name new parts\' signals (on / off)',
  keyWheel: 'Wheel',
  remove: 'Remove what you look at',
  take: 'Take what you look at',
  undo: 'Undo',
  redo: 'Redo',
  slots: 'Hand slots',
  hide: 'Hide this help',
  exit: 'Leave',
  help: 'Help',
  empty: 'empty',
  inventoryTitle: 'Inventory',
  inventoryHint: 'Pick a part to hold, then look where it goes and press E or click. Slots 1 to 9 hold your favourites.',
  search: 'Search parts',
  nothingFound: 'No part matches.',
  close: 'Close',
  keyTab: 'Tab',
  keyCtrl: 'Ctrl',
  keyEsc: 'Esc',
  clearSlot: 'Empty slot {n}',
  slotTitle: 'Slot {n}: {name}',
})

const PACKS = (state: EditorState): PartPackage[] => {
  const seen = new Set<string>()
  return [...state.bundledPackages, ...state.userPackages].filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)))
}

/** the keys held right now (by physical code), for the pressed look of the key caps */
function useHeldCodes(): ReadonlySet<string> {
  const [held, setHeld] = useState<ReadonlySet<string>>(new Set())
  useEffect(() => {
    const down = (e: KeyboardEvent): void => setHeld((h) => (h.has(e.code) ? h : new Set(h).add(e.code)))
    const up = (e: KeyboardEvent): void =>
      setHeld((h) => {
        if (!h.has(e.code)) return h
        const n = new Set(h)
        n.delete(e.code)
        return n
      })
    const clear = (): void => setHeld(new Set())
    window.addEventListener('keydown', down, true)
    window.addEventListener('keyup', up, true)
    window.addEventListener('blur', clear)
    return () => {
      window.removeEventListener('keydown', down, true)
      window.removeEventListener('keyup', up, true)
      window.removeEventListener('blur', clear)
    }
  }, [])
  return held
}

function Cap({ label, code, held, wide }: { label: string; code: string | readonly string[]; held: ReadonlySet<string>; wide?: boolean }) {
  const down = typeof code === 'string' ? held.has(code) : code.some((c) => held.has(c))
  return <kbd className={'pilot-pk-cap' + (down ? ' down' : '') + (wide ? ' wide' : '')}>{label}</kbd>
}

/** Translucent key caps over the walk: the movement keys, and what each build key does. H hides them. */
export function PilotKeys({ state }: { state: EditorState }) {
  const held = useHeldCodes()
  if (!state.pilotKeys) return null
  const row = (caps: React.ReactNode, text: string, dim = false) => (
    <div className={'pilot-pk-row' + (dim ? ' dim' : '')}>
      <span className="pilot-pk-caps">{caps}</span>
      <span className="pilot-pk-text">{text}</span>
    </div>
  )
  const off = !state.pilotBuild
  return (
    <>
      <div className="pilot-pk-move" aria-hidden="true">
        <Cap label="W" code="KeyW" held={held} />
        <div className="pilot-pk-move-row">
          <Cap label="A" code="KeyA" held={held} />
          <Cap label="S" code="KeyS" held={held} />
          <Cap label="D" code="KeyD" held={held} />
        </div>
        <span className="pilot-pk-text">{t(M.walk)}</span>
      </div>
      <div className="pilot-pk-list" aria-hidden="true">
        {row(<Cap label="E" code={['KeyE', 'KeyF']} held={held} />, t(M.use))}
        {row(<Cap label="B" code="KeyB" held={held} />, t(M.build))}
        {row(<Cap label={t(M.keyTab)} code="Tab" held={held} wide />, t(M.inventory))}
        {row(<Cap label="R" code="KeyR" held={held} />, t(M.turn), off)}
        {row(<Cap label={t(M.keyWheel)} code="" held={held} wide />, t(M.wheel), off)}
        {row(<Cap label="G" code="KeyG" held={held} />, t(M.move), off)}
        {row(<Cap label="T" code="KeyT" held={held} />, t(M.editPart), off)}
        {row(<Cap label="K" code="KeyK" held={held} />, t(M.wire), off)}
        {row(<Cap label="X" code="KeyX" held={held} />, t(M.remove), off)}
        {row(<Cap label="V" code="KeyV" held={held} />, t(M.take), off)}
        {row(
          <>
            <Cap label={t(M.keyCtrl)} code={['ControlLeft', 'ControlRight']} held={held} wide />
            <Cap label="Z" code="KeyZ" held={held} />
          </>,
          t(M.undo),
        )}
        {row(
          <>
            <Cap label={t(M.keyCtrl)} code={['ControlLeft', 'ControlRight']} held={held} wide />
            <Cap label="Y" code="KeyY" held={held} />
          </>,
          t(M.redo),
        )}
        {row(<Cap label="1-9" code={['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9']} held={held} wide />, t(M.slots), off)}
        {row(<Cap label="H" code="KeyH" held={held} />, t(M.hide))}
        {row(<Cap label={t(M.keyEsc)} code="Escape" held={held} wide />, t(M.exit))}
      </div>
    </>
  )
}

/** The nine hand slots along the bottom while building; the held one is lit. */
export function PilotHotbar({ state }: { state: EditorState }) {
  if (!state.pilotBuild) return null
  const byId = new Map(PACKS(state).map((p) => [p.id, p]))
  return (
    <div className="pilot-pk-hotbar" aria-hidden="true">
      {state.pilotHotbar.map((id, i) => {
        const pkg = id === null ? undefined : byId.get(id)
        return (
          <div key={i} className={'pilot-pk-slot' + (id !== null && id === state.pilotPackageId ? ' held' : '')} title={t(M.slotTitle, { n: i + 1, name: pkg?.name ?? t(M.empty) })}>
            <span className="pilot-pk-slot-n">{i + 1}</span>
            {pkg && <img src={versionedAssetUrl(`/thumbnails/pkg/${packageThumbFile(pkg.id)}.webp`)} alt="" draggable={false} />}
          </div>
        )
      })}
    </div>
  )
}

/** The inventory: every part you can build with, searchable, with undo and redo. Opens with Tab, and frees the pointer. */
export function PilotInventory({ store, state }: { store: EditorStore; state: EditorState }) {
  const [query, setQuery] = useState('')
  const packs = useMemo(() => PACKS(state), [state.bundledPackages, state.userPackages]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!state.pilotInventory) return null
  const q = query.trim().toLowerCase()
  const shown = packs.filter((p) => q === '' || p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q))
  const cats = categoryOrder(shown.map((p) => packageCategory(p)))
  return (
    <div className="pilot-pk-inv-backdrop" onPointerDown={(e) => e.stopPropagation()}>
      <div className="pilot-pk-inv" role="dialog" aria-label={t(M.inventoryTitle)}>
        <div className="pilot-pk-inv-head">
          <h2>{t(M.inventoryTitle)}</h2>
          <button className="pilot-pk-inv-btn" disabled={!store.canUndo} onClick={() => store.undo()}>
            {t(M.undo)}
          </button>
          <button className="pilot-pk-inv-btn" disabled={!store.canRedo} onClick={() => store.redo()}>
            {t(M.redo)}
          </button>
          <button className="pilot-pk-inv-btn" onClick={() => store.setPilotInventory(false)}>
            {t(M.close)}
          </button>
        </div>
        <p className="pilot-pk-inv-hint">{t(M.inventoryHint)}</p>
        <input className="pilot-pk-inv-search" autoFocus placeholder={t(M.search)} value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="pilot-pk-inv-slots">
          {state.pilotHotbar.map((id, i) => {
            const pkg = id === null ? undefined : packs.find((p) => p.id === id)
            return (
              <div key={i} className={'pilot-pk-slot' + (id !== null && id === state.pilotPackageId ? ' held' : '')}>
                <button className="pilot-pk-slot-btn" title={t(M.slotTitle, { n: i + 1, name: pkg?.name ?? t(M.empty) })} onClick={() => store.pickPilotSlot(i)}>
                  <span className="pilot-pk-slot-n">{i + 1}</span>
                  {pkg && <img src={versionedAssetUrl(`/thumbnails/pkg/${packageThumbFile(pkg.id)}.webp`)} alt="" draggable={false} />}
                </button>
                {pkg && (
                  <button className="pilot-pk-slot-x" aria-label={t(M.clearSlot, { n: i + 1 })} title={t(M.clearSlot, { n: i + 1 })} onClick={() => store.clearPilotSlot(i)}>
                    ×
                  </button>
                )}
              </div>
            )
          })}
        </div>
        <div className="pilot-pk-inv-list">
          {shown.length === 0 && <p className="pilot-pk-inv-empty">{t(M.nothingFound)}</p>}
          {cats.map((cat) => (
            <section key={cat}>
              <h3>{cat}</h3>
              <div className="pilot-pk-inv-grid">
                {shown
                  .filter((p) => sameCategory(packageCategory(p), cat))
                  .map((p) => (
                    <button key={p.id} className={'pilot-pk-card' + (p.id === state.pilotPackageId ? ' held' : '')} onClick={() => store.holdPilotPart(p.id)}>
                      <img src={versionedAssetUrl(`/thumbnails/pkg/${packageThumbFile(p.id)}.webp`)} alt="" draggable={false} />
                      <span>{p.name}</span>
                    </button>
                  ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
