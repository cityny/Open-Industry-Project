import { defineMessages, t } from '../../core/i18n'
import type { EditorState, EditorStore } from '../store/store'
import { PilotHotbar, PilotInventory, PilotKeys } from './PilotBuildHud'

const M = defineMessages('pilotHud', {
  help: 'WASD move · E interact · Esc exit',
})

/** First-person Pilot Mode overlay: a fixed crosshair, a context prompt, the translucent key help, and the build hand and inventory. */
export function PilotHud({ prompt, store, state }: { prompt: string | null; store: EditorStore; state: EditorState }) {
  return (
    <div className="pilot-hud">
      <div className="pilot-crosshair" />
      {prompt && (
        <div className="pilot-prompt">
          <kbd>E</kbd> {prompt}
        </div>
      )}
      {!state.pilotKeys && <div className="pilot-help">{t(M.help)}</div>}
      <PilotKeys state={state} />
      <PilotHotbar state={state} />
      <PilotInventory store={store} state={state} />
    </div>
  )
}
