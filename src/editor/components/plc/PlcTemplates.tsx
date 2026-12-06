import { useState } from 'react'
import type { ReactElement } from 'react'
import { defineMessages, t } from '../../../core/i18n'
import { addTemplateProgram, PLC_TEMPLATES, templateCode } from '../../program/templates'
import type { PlcTemplate } from '../../program/templates'
import type { EditorStore } from '../../store/store'
import { CloseIcon } from '../toolbarIcons'

const M = defineMessages('plcTemplates', {
  button: 'Templates',
  buttonHint: 'Add a small starter program with an explanation of each step',
  title: 'Starter programs',
  close: 'Close',
  intro: 'Each template is a short complete program with comments that explain it step by step. Adding one puts it in your project as a new program that runs on the default task. Wire its inputs and outputs to parts afterwards.',
  add: 'Add to project',
  added: 'Added as {name}. Its inputs and outputs are in the Watch panel.',
  viewOnly: 'This project is view-only, so nothing can be added.',
  'startStop.title': 'Start / stop with seal-in',
  'startStop.summary': 'The first program of any motor circuit: a push button starts it and it keeps itself on.',
  'eyeStop.title': 'Conveyor that stops when backed up',
  'eyeStop.summary': 'Runs until a photo-eye stays blocked for 2 seconds, then stops and flags it.',
  'trafficLight.title': 'Traffic light',
  'trafficLight.summary': 'Three lamps that step through red, green and yellow on a self-restarting timer.',
  'partCounter.title': 'Part counter',
  'partCounter.summary': 'Counts the boxes that pass an eye and reports when a batch of 10 is full.',
  'blinker.title': 'Blinking lamp',
  'blinker.summary': 'A lamp that blinks once a second while it is enabled, built from two timers.',
})

const TEXT: Record<string, { title: keyof typeof M; summary: keyof typeof M }> = {
  'start-stop': { title: 'startStop.title', summary: 'startStop.summary' },
  'eye-stop': { title: 'eyeStop.title', summary: 'eyeStop.summary' },
  'traffic-light': { title: 'trafficLight.title', summary: 'trafficLight.summary' },
  'part-counter': { title: 'partCounter.title', summary: 'partCounter.summary' },
  blinker: { title: 'blinker.title', summary: 'blinker.summary' },
}

/** The action bar's Templates button and the dialog it opens. */
export function PlcTemplatesButton({ store, viewOnly }: { store: EditorStore; viewOnly: boolean }): ReactElement {
  const [open, setOpen] = useState(false)
  const [picked, setPicked] = useState<PlcTemplate>(PLC_TEMPLATES[0]!)
  const [note, setNote] = useState<string | null>(null)
  const add = (): void => {
    const done = addTemplateProgram(store, picked)
    setNote('error' in done ? done.error : t(M.added, { name: done.name }))
  }
  return (
    <>
      <button type="button" className="plc-act" data-testid="plc-act-templates" title={t(M.buttonHint)} onClick={() => setOpen(true)}>
        <span>{t(M.button)}</span>
      </button>
      {open && (
        <div className="author-backdrop" data-testid="plc-templates" onPointerDown={() => setOpen(false)}>
          <div className="author-dialog projects-dialog" onPointerDown={(e) => e.stopPropagation()}>
            <div className="author-head">
              <h2>{t(M.title)}</h2>
              <button className="author-close" aria-label={t(M.close)} onClick={() => setOpen(false)}>
                <CloseIcon />
              </button>
            </div>
            <p className="author-intro">{t(M.intro)}</p>
            <div className="projects-list">
              {PLC_TEMPLATES.map((tpl) => (
                <div className="projects-row" key={tpl.id} data-current={tpl.id === picked.id}>
                  <button className="projects-name" onClick={() => { setPicked(tpl); setNote(null) }}>
                    <span className="projects-label">{t(M[TEXT[tpl.id]!.title])}</span>
                    <span className="projects-path">{t(M[TEXT[tpl.id]!.summary])}</span>
                  </button>
                </div>
              ))}
            </div>
            <pre className="plc-template-code">{templateCode(picked, picked.baseName)}</pre>
            <div className="cloud-controls">
              <button className="projects-action" data-testid="plc-template-add" disabled={viewOnly} title={viewOnly ? t(M.viewOnly) : undefined} onClick={add}>
                {t(M.add)}
              </button>
            </div>
            {note !== null && <p className="cloud-status">{note}</p>}
          </div>
        </div>
      )}
    </>
  )
}
