import { useState } from 'react'
import type { ReactElement } from 'react'
import { defineMessages, t } from '../../../core/i18n'
import type { PartInstance } from '../../../core/types'
import { lineStatus, qualifyFixes } from '../../program/lineStatus'
import type { LineDevice } from '../../program/lineStatus'
import type { EditorStore } from '../../store/store'
import { CloseIcon } from '../toolbarIcons'

const M = defineMessages('plcLine', {
  button: 'My line',
  buttonHint: 'See which parts are connected to the program, and connect the ones that are not',
  buttonProblems: 'My line ({count})',
  title: 'My line',
  close: 'Close',
  intro: 'A part is connected to the program when a tag field of the part holds a name the program declares. Pick the name from the list to connect it.',
  summary: '{connected} of {parts} parts connected',
  unknown: '{count} with a name the program does not declare',
  unconnected: '{count} not connected',
  unused: '{count} program signals no part uses',
  allGood: 'Everything is connected.',
  cables: 'Draw cables in the scene from each connected part to the PLC CPU part',
  noParts: 'No part in the scene has tag fields yet. Add parts from the catalog, or use First automation.',
  partsHeading: 'Parts',
  tagsHeading: 'Program inputs and outputs',
  stateConnected: 'connected',
  stateUnconnected: 'not connected',
  stateUnknown: 'unknown name',
  stateBare: 'needs the program name',
  bareHint: 'This project has several programs, so a signal name must say which program it belongs to, like Blinker.Enable.',
  fixAll: 'Add the program name to {count} signals',
  fixOne: 'Use {name}',
  select: 'Select',
  selectTitle: 'Select this part in the scene',
  none: '(none)',
  notUsed: 'no part uses it',
  input: 'input',
  output: 'output',
  inputHint: 'The program reads it: a part writes it',
  outputHint: 'The program writes it: a part reads it',
})

/** write one tag field of a part: the same commit the Inspector's field makes */
function connect(store: EditorStore, id: string, key: string, value: string): void {
  const scene = store.getState().scene
  store.commit(
    'Connect ' + key,
    { ...scene, parts: scene.parts.map((p) => (p.id === id ? ({ ...p, params: { ...(p.params as Record<string, unknown>), [key]: value } } as PartInstance) : p)) },
    { coalesceKey: 'param:' + id + ':' + key },
  )
}

function DeviceRow({ d, store, viewOnly, onPick }: { d: LineDevice; store: EditorStore; viewOnly: boolean; onPick: () => void }): ReactElement {
  const bareCount = d.fields.filter((f) => f.state === 'bare').length
  const label = d.state === 'connected' ? t(M.stateConnected) : bareCount > 0 ? t(M.stateBare) : d.state === 'unknown' ? t(M.stateUnknown) : t(M.stateUnconnected)
  const fields = d.fields.filter((f) => f.value !== '' || f.options.length > 0)
  return (
    <div className="line-device" data-state={d.state} data-testid="line-device">
      <div className="line-device-head">
        <span className={'line-dot line-dot-' + d.state} aria-hidden="true" />
        <strong>{d.name}</strong>
        <span className="line-kind">{d.kind}</span>
        <span className="line-state">{label}</span>
        <button className="projects-action" title={t(M.selectTitle)} onClick={onPick}>
          {t(M.select)}
        </button>
      </div>
      {fields.map((f) => (
        <label className="line-field" key={f.key}>
          <span className="line-field-label">{f.label}</span>
          <select value={f.value} disabled={viewOnly} data-testid="line-field" onChange={(e) => connect(store, d.id, f.key, e.target.value)}>
            <option value="">{t(M.none)}</option>
            {(f.state === 'unknown' || f.state === 'bare') && <option value={f.value}>{f.value}</option>}
            {f.options.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
          {f.state === 'bare' && f.fix !== undefined && (
            <button className="projects-action" title={t(M.bareHint)} disabled={viewOnly} onClick={() => connect(store, d.id, f.key, f.fix!)}>
              {t(M.fixOne, { name: f.fix })}
            </button>
          )}
        </label>
      ))}
    </div>
  )
}

/** The action bar's My line button (with a count of what needs attention) and the dialog it opens. */
export function PlcLineButton({ store, parts, source, viewOnly, onPickPart }: { store: EditorStore; parts: readonly PartInstance[]; source: string; viewOnly: boolean; onPickPart: (id: string) => void }): ReactElement {
  const [open, setOpen] = useState(false)
  const s = lineStatus(parts, source)
  const problems = s.counts.unconnected + s.counts.unknown
  const fixes = qualifyFixes(s)
  const fixAll = (): void => {
    const scene = store.getState().scene
    store.commit('Add the program name to signals', { ...scene, parts: scene.parts.map((p) => { const mine = fixes.filter((x) => x.id === p.id); return mine.length === 0 ? p : ({ ...p, params: { ...(p.params as Record<string, unknown>), ...Object.fromEntries(mine.map((x) => [x.key, x.value])) } } as PartInstance) }) })
  }
  return (
    <>
      <button type="button" className="plc-act" data-testid="plc-act-line" title={t(M.buttonHint)} onClick={() => setOpen(true)}>
        <span>{problems > 0 ? t(M.buttonProblems, { count: problems }) : t(M.button)}</span>
      </button>
      {open && (
        <div className="author-backdrop" data-testid="plc-line" onPointerDown={() => setOpen(false)}>
          <div className="author-dialog projects-dialog" onPointerDown={(e) => e.stopPropagation()}>
            <div className="author-head">
              <h2>{t(M.title)}</h2>
              <button className="author-close" aria-label={t(M.close)} onClick={() => setOpen(false)}>
                <CloseIcon />
              </button>
            </div>
            <p className="author-intro">{t(M.intro)}</p>
            {s.devices.length === 0 ? (
              <p className="author-intro">{t(M.noParts)}</p>
            ) : (
              <p className="cloud-status" data-testid="line-summary">
                {t(M.summary, { connected: s.counts.connected, parts: s.counts.parts })}
                {s.counts.unknown > 0 && ' · ' + t(M.unknown, { count: s.counts.unknown })}
                {s.counts.unconnected > 0 && ' · ' + t(M.unconnected, { count: s.counts.unconnected })}
                {s.counts.unusedTags > 0 && ' · ' + t(M.unused, { count: s.counts.unusedTags })}
                {problems === 0 && s.counts.unusedTags === 0 && ' · ' + t(M.allGood)}
              </p>
            )}
            {fixes.length > 0 && (
              <p className="cloud-status">
                {t(M.bareHint)}{' '}
                <button className="projects-action" data-testid="line-fix-all" disabled={viewOnly} onClick={fixAll}>
                  {t(M.fixAll, { count: fixes.length })}
                </button>
              </p>
            )}
            <label className="cloud-auto">
              <input type="checkbox" data-testid="line-cables" checked={store.getState().showCables} onChange={(e) => store.setShowCables(e.target.checked)} />
              <span>{t(M.cables)}</span>
            </label>
            {s.devices.length > 0 && <h3 className="line-heading">{t(M.partsHeading)}</h3>}
            <div className="line-list">
              {s.devices.map((d) => (
                <DeviceRow key={d.id} d={d} store={store} viewOnly={viewOnly} onPick={() => { setOpen(false); onPickPart(d.id) }} />
              ))}
            </div>
            {s.tags.length > 0 && <h3 className="line-heading">{t(M.tagsHeading)}</h3>}
            <div className="line-list">
              {s.tags.map((tag) => (
                <div className="line-tag" key={tag.program + '.' + tag.name} data-used={tag.used}>
                  <span className={'line-dot line-dot-' + (tag.used ? 'connected' : 'unconnected')} aria-hidden="true" />
                  <strong>{tag.name}</strong>
                  <span className="line-kind" title={t(tag.section === 'VAR_INPUT' ? M.inputHint : M.outputHint)}>
                    {t(tag.section === 'VAR_INPUT' ? M.input : M.output)} · {tag.type} · {tag.program}
                  </span>
                  {!tag.used && <span className="line-state">{t(M.notUsed)}</span>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
