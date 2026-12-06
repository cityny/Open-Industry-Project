import { useState } from 'react'
import type { ReactElement } from 'react'
import { defineMessages, t } from '../../../core/i18n'
import { buildScenario, SCENARIOS } from '../../program/assistant'
import type { Scenario } from '../../program/assistant'
import type { TemplateForm } from '../../program/templates'
import type { EditorStore } from '../../store/store'
import { CloseIcon } from '../toolbarIcons'

const M = defineMessages('plcAssistant', {
  button: 'First automation',
  buttonHint: 'Build a small working line in one click: the parts, their signals and the program',
  title: 'First automation',
  close: 'Close',
  intro: 'Pick something to build. The assistant places the parts to the right of your scene, gives each part the signal name its program expects, and adds the program. That name match is the whole connection: a part and a program variable with the same name are wired.',
  build: 'Build it',
  formLabel: 'Write the program as',
  formLadder: 'Ladder',
  formText: 'Text (Structured Text)',
  viewOnly: 'This project is view-only, so nothing can be built.',
  built: 'Built. The program is {program}. Parts: {parts}.',
  tryIt: 'To try it',
  'conveyorStartStop.title': 'Start and stop a conveyor',
  'conveyorStartStop.summary': 'A conveyor, a green Start button and a red Stop button, and the program that links them.',
  'conveyorStartStop.steps': 'Press Play. Click the Start button (or walk up in pilot mode and press E on it): the conveyor runs and stays running. Click Stop and it stops. In the Watch panel you can see Start, Stop and Run change.',
  'conveyorEye.title': 'Conveyor that stops when backed up',
  'conveyorEye.summary': 'A conveyor, a photo-eye over it and a Start switch. The conveyor stops if the eye stays blocked for 2 seconds.',
  'conveyorEye.steps': 'Press Play and switch Start on. Put a box on the conveyor and hold it under the eye (pilot mode: pick it up with E). After 2 seconds Blocked turns on and the conveyor stops. Move the sensor if it does not look at the belt.',
  'partCounter.title': 'Count boxes',
  'partCounter.summary': 'A conveyor, a photo-eye and a Reset button, with a counter that reports when 10 boxes have passed.',
  'partCounter.steps': 'Add a Box Spawner at the start of the conveyor (Parts dock) so boxes arrive, then press Play. Watch Full in the Watch panel: it turns on at the tenth box. Reset clears the count.',
  'trafficLight.title': 'Traffic light',
  'trafficLight.summary': 'Three lamps that go red, green, yellow, three seconds each.',
  'trafficLight.steps': 'Press Play. The lamps light one after another by themselves. Open the program to see how a timer and a counter of the phase do it.',
  'blinker.title': 'Blinking lamp',
  'blinker.summary': 'A lamp and an Enable switch: the lamp blinks once a second while the switch is on.',
  'blinker.steps': 'Press Play and click the Enable switch. The lamp blinks. Click it again and the lamp goes out.',
})

const TEXT: Record<string, { title: keyof typeof M; summary: keyof typeof M; steps: keyof typeof M }> = {
  'conveyor-start-stop': { title: 'conveyorStartStop.title', summary: 'conveyorStartStop.summary', steps: 'conveyorStartStop.steps' },
  'conveyor-eye': { title: 'conveyorEye.title', summary: 'conveyorEye.summary', steps: 'conveyorEye.steps' },
  'part-counter': { title: 'partCounter.title', summary: 'partCounter.summary', steps: 'partCounter.steps' },
  'traffic-light': { title: 'trafficLight.title', summary: 'trafficLight.summary', steps: 'trafficLight.steps' },
  blinker: { title: 'blinker.title', summary: 'blinker.summary', steps: 'blinker.steps' },
}

/** The action bar's First automation button and the dialog it opens. */
export function PlcAssistantButton({ store, viewOnly, onLanded }: { store: EditorStore; viewOnly: boolean; onLanded: (name: string) => void }): ReactElement {
  const [open, setOpen] = useState(false)
  const [picked, setPicked] = useState<Scenario>(SCENARIOS[0]!)
  const [form, setForm] = useState<TemplateForm>('ladder')
  const [note, setNote] = useState<string | null>(null)
  const build = (): void => {
    const r = buildScenario(store, picked, form)
    if (!r.ok) return setNote(r.error)
    setNote(t(M.built, { program: r.program, parts: r.parts.join(', ') }))
    setOpen(false)
    onLanded(r.program)
  }
  const text = TEXT[picked.id]!
  return (
    <>
      <button type="button" className="plc-act" data-testid="plc-act-assistant" title={t(M.buttonHint)} onClick={() => setOpen(true)}>
        <span>{t(M.button)}</span>
      </button>
      {open && (
        <div className="author-backdrop" data-testid="plc-assistant" onPointerDown={() => setOpen(false)}>
          <div className="author-dialog projects-dialog" onPointerDown={(e) => e.stopPropagation()}>
            <div className="author-head">
              <h2>{t(M.title)}</h2>
              <button className="author-close" aria-label={t(M.close)} onClick={() => setOpen(false)}>
                <CloseIcon />
              </button>
            </div>
            <p className="author-intro">{t(M.intro)}</p>
            <div className="projects-list">
              {SCENARIOS.map((sc) => (
                <div className="projects-row" key={sc.id} data-current={sc.id === picked.id}>
                  <button className="projects-name" onClick={() => { setPicked(sc); setNote(null) }}>
                    <span className="projects-label">{t(M[TEXT[sc.id]!.title])}</span>
                    <span className="projects-path">{t(M[TEXT[sc.id]!.summary])}</span>
                  </button>
                </div>
              ))}
            </div>
            <p className="author-intro">
              <strong>{t(M.tryIt)}: </strong>
              {t(M[text.steps])}
            </p>
            <div className="cloud-controls">
              <span>{t(M.formLabel)}</span>
              <label>
                <input type="radio" name="asst-form" checked={form === 'ladder'} onChange={() => setForm('ladder')} /> {t(M.formLadder)}
              </label>
              <label>
                <input type="radio" name="asst-form" checked={form === 'text'} onChange={() => setForm('text')} /> {t(M.formText)}
              </label>
              <button className="projects-action" data-testid="plc-assistant-build" disabled={viewOnly} title={viewOnly ? t(M.viewOnly) : undefined} onClick={build}>
                {t(M.build)}
              </button>
            </div>
            {note !== null && <p className="cloud-status">{note}</p>}
          </div>
        </div>
      )}
    </>
  )
}
