// The PLC panel's action bar: the controller's state as a badge, then the run commands. The commands are the app's own
// (commands.ts), so what greys one out greys it out everywhere and the key hints are the same.
import type { ReactElement } from 'react'
import { commandDisabledReason, commandEnabled, getCommand, runCommand } from '../../commands'
import { defineMessages, t } from '../../../core/i18n'
import { PauseIcon, RunIcon, StopIcon } from './plcIcons'
import { PlcTemplatesButton } from './PlcTemplates'
import { PlcAssistantButton } from './PlcAssistant'
import { PlcLineButton } from './PlcLine'
import type { PartInstance } from '../../../core/types'
import type { EditorStore } from '../../store/store'

const M = defineMessages('plcActionBar', {
  label: 'Controller actions',
  stateRun: 'RUN',
  stateStop: 'STOP',
  stateError: 'ERROR',
  stateRunHint: 'The simulation is running and the program is scanning',
  stateStopHint: 'The simulation is stopped, so the program is not scanning',
  stateErrorHint: 'The program has a problem. Read the message under the code',
  run: 'Run',
  pause: 'Pause',
  stop: 'Stop',
})

export interface PlcActionBarProps {
  running: boolean
  /** a program is attached to the running simulation */
  attached: boolean
  /** the program has a problem on screen */
  faulted: boolean
  /** the open project, for the starter-program templates */
  store: EditorStore
  viewOnly: boolean
  /** a program was added from a template: show it in its own face */
  onLanded: (name: string) => void
  /** the scene's parts and the program text, for the My line summary */
  parts: readonly PartInstance[]
  source: string
}

type Cmd = { id: string; testid: string; label: string; icon: ReactElement }

export function PlcActionBar({ running, attached, faulted, store, viewOnly, onLanded, parts, source }: PlcActionBarProps): ReactElement {
  const state = faulted ? 'error' : running && attached ? 'run' : 'stop'
  const stateLabel = state === 'error' ? t(M.stateError) : state === 'run' ? t(M.stateRun) : t(M.stateStop)
  const stateHint = state === 'error' ? t(M.stateErrorHint) : state === 'run' ? t(M.stateRunHint) : t(M.stateStopHint)
  const cmds: Cmd[] = [
    { id: 'sim.run', testid: 'plc-act-run', label: t(M.run), icon: <RunIcon /> },
    { id: 'sim.pause', testid: 'plc-act-pause', label: t(M.pause), icon: <PauseIcon /> },
    { id: 'sim.stop', testid: 'plc-act-stop', label: t(M.stop), icon: <StopIcon /> },
  ]
  return (
    <div className="plc-actbar" role="toolbar" aria-label={t(M.label)} data-testid="plc-actionbar">
      <span className={`plc-cpu plc-cpu-${state}`} data-testid="plc-cpu-state" data-state={state} title={stateHint}>
        <span className="plc-cpu-dot" aria-hidden="true" />
        {stateLabel}
      </span>
      <span className="plc-actbar-sep" aria-hidden="true" />
      {cmds.map((c) => {
        const on = commandEnabled(c.id)
        const accel = getCommand(c.id)?.accelerator
        const why = on ? undefined : (commandDisabledReason(c.id) ?? undefined)
        return (
          <button
            key={c.id}
            type="button"
            className={`plc-act plc-act-${c.id.slice(4)}`}
            data-testid={c.testid}
            disabled={!on}
            title={why ?? (accel ? `${c.label} (${accel})` : c.label)}
            onClick={() => runCommand(c.id)}
          >
            {c.icon}
            <span>{c.label}</span>
          </button>
        )
      })}
      <span className="plc-actbar-sep" aria-hidden="true" />
      <PlcLineButton store={store} parts={parts} source={source} viewOnly={viewOnly} onPickPart={(id) => store.select(id)} />
      <PlcAssistantButton store={store} viewOnly={viewOnly} onLanded={onLanded} />
      <PlcTemplatesButton store={store} viewOnly={viewOnly} onLanded={onLanded} />
    </div>
  )
}
