// Guided starter programs for the PLC panel (docs/fork-design.md): each is a small, complete PROGRAM in Structured Text
// with comments that walk through it, written for this project. Adding one puts it in the program as a PROGRAM block with its
// own instance on the default task, as the organizer's "+ Program" does, so it runs at once and its tags show up for wiring.

import { flattenDocument, parseDocument, unusedName } from '../../plc'
import type { EditorStore } from '../store/store'
import { commitProgramAddition } from './controllerCommit'

export interface PlcTemplate {
  id: string
  /** the PROGRAM's name, made unique when it is added */
  baseName: string
  /** the code, with {name} where the PROGRAM's name goes */
  code: string
  /** the same program written as a ladder diagram, when it can be */
  ladder?: string
}

export type TemplateForm = 'ladder' | 'text'

export const PLC_TEMPLATES: readonly PlcTemplate[] = [
  {
    id: 'start-stop',
    baseName: 'StartStop',
    code: `PROGRAM {name}
(* Start and stop with a seal-in.
   1. Start is a push button that is only pressed for a moment.
   2. Run stays on after Start is released, because Run feeds itself back (the seal-in).
   3. Stop breaks the circuit and Run falls. *)
VAR_INPUT
  Start : BOOL;
  Stop : BOOL;
END_VAR
VAR_OUTPUT
  Run : BOOL;
END_VAR

Run := (Run OR Start) AND NOT Stop;
END_PROGRAM`,
    ladder: `PROGRAM {name}
(* Start and stop with a seal-in, as a ladder.
   Rung 1: the contact Start OR the contact Run (the branch) in series with the closed contact Stop energises the coil Run.
   Run feeds back through its own contact, so it stays on after Start is released until Stop opens the rung. *)
VAR_INPUT
  Start : BOOL;
  Stop : BOOL;
END_VAR
VAR_OUTPUT
  Run : BOOL;
END_VAR
LADDER
  [|Start|, |Run|] |/Stop| (Run);
END_LADDER
END_PROGRAM`,
  },
  {
    id: 'eye-stop',
    baseName: 'EyeStop',
    code: `PROGRAM {name}
(* A conveyor that stops when its photo-eye stays blocked.
   1. Start lets the conveyor run.
   2. A box that passes the eye blocks it for a moment, and nothing happens.
   3. If the eye stays blocked for 2 seconds the line is backed up: Blocked turns on and Run drops. *)
VAR_INPUT
  Start : BOOL;
  Eye : BOOL;
END_VAR
VAR_OUTPUT
  Run : BOOL;
  Blocked : BOOL;
END_VAR
VAR
  Delay : TON;
END_VAR

Delay(IN := Eye, PT := T#2s);
Blocked := Delay.Q;
Run := Start AND NOT Blocked;
END_PROGRAM`,
    ladder: `PROGRAM {name}
(* A conveyor that stops when its photo-eye stays blocked, as a ladder.
   Rung 1: while Eye is on, the timer Delay counts 2 seconds; when it finishes the coil Blocked turns on.
   Rung 2: Start and not Blocked energise Run. *)
VAR_INPUT
  Start : BOOL;
  Eye : BOOL;
END_VAR
VAR_OUTPUT
  Run : BOOL;
  Blocked : BOOL;
END_VAR
VAR
  Delay : TON;
END_VAR
LADDER
  |Eye| Delay(IN, PT := T#2s) (Blocked);
  |Start| |/Blocked| (Run);
END_LADDER
END_PROGRAM`,
  },
  {
    id: 'traffic-light',
    baseName: 'TrafficLight',
    code: `PROGRAM {name}
(* A traffic light that steps red, green, yellow, three seconds each.
   1. Tick is a timer that restarts itself: while Advance is false it counts, and when it runs out Advance
      is true for one scan, which turns the timer off and back on.
   2. Each Advance moves Phase on: 0, 1, 2, then back to 0.
   3. The three lamps are just comparisons with Phase. *)
VAR_OUTPUT
  Red : BOOL;
  Green : BOOL;
  Yellow : BOOL;
END_VAR
VAR
  Tick : TON;
  Advance : BOOL;
  Phase : INT;
END_VAR

Tick(IN := NOT Advance, PT := T#3s);
Advance := Tick.Q;
IF Advance THEN
  Phase := (Phase + 1) MOD 3;
END_IF;
Red := Phase = 0;
Green := Phase = 1;
Yellow := Phase = 2;
END_PROGRAM`,
    ladder: `PROGRAM {name}
(* A traffic light that steps red, green, yellow, three seconds each, as a ladder.
   Rung 1: the timer Tick counts while Advance is off; when it ends Advance turns on for one scan.
   Rung 2: Advance adds 1 to Phase. Rung 3: when Phase reaches 3 it goes back to 0.
   Rungs 4 to 6: each lamp is a comparison with Phase. *)
VAR_OUTPUT
  Red : BOOL;
  Green : BOOL;
  Yellow : BOOL;
END_VAR
VAR
  Tick : TON;
  Advance : BOOL;
  Phase : INT;
END_VAR
LADDER
  |/Advance| Tick(IN, PT := T#3s) (Advance);
  |Advance| ADD(IN1 := Phase, IN2 := 1, OUT => Phase);
  GE(IN1 := Phase, IN2 := 3, OUT) MOVE(IN := 0, OUT => Phase);
  EQ(IN1 := Phase, IN2 := 0, OUT) (Red);
  EQ(IN1 := Phase, IN2 := 1, OUT) (Green);
  EQ(IN1 := Phase, IN2 := 2, OUT) (Yellow);
END_LADDER
END_PROGRAM`,
  },
  {
    id: 'part-counter',
    baseName: 'PartCounter',
    code: `PROGRAM {name}
(* Count the boxes that pass an eye and say when a batch is full.
   1. Counter adds one each time Eye goes from off to on.
   2. Count shows the total so far, and Full turns on when it reaches the batch size (10).
   3. Reset sets the count back to zero for the next batch. *)
VAR_INPUT
  Eye : BOOL;
  Reset : BOOL;
END_VAR
VAR_OUTPUT
  Count : INT;
  Full : BOOL;
END_VAR
VAR
  Counter : CTU;
END_VAR

Counter(CU := Eye, R := Reset, PV := 10);
Count := Counter.CV;
Full := Counter.Q;
END_PROGRAM`,
    ladder: `PROGRAM {name}
(* Count the boxes that pass an eye, as a ladder.
   Rung 1: each time Eye goes on, the counter Counter adds one; Reset clears it; the coil Full turns on at 10. *)
VAR_INPUT
  Eye : BOOL;
  Reset : BOOL;
END_VAR
VAR_OUTPUT
  Full : BOOL;
END_VAR
VAR
  Counter : CTU;
END_VAR
LADDER
  |Eye| Counter(CU, R := Reset, PV := 10) (Full);
END_LADDER
END_PROGRAM`,
  },
  {
    id: 'blinker',
    baseName: 'Blinker',
    code: `PROGRAM {name}
(* A lamp that blinks once a second while Enable is on.
   1. OffTimer waits half a second with the lamp off, then turns it on.
   2. OnTimer waits half a second with the lamp on, then turns it off.
   3. Taking Enable away puts the lamp out at once. *)
VAR_INPUT
  Enable : BOOL;
END_VAR
VAR_OUTPUT
  Lamp : BOOL;
END_VAR
VAR
  OffTimer : TON;
  OnTimer : TON;
END_VAR

OffTimer(IN := Enable AND NOT Lamp, PT := T#500ms);
OnTimer(IN := Enable AND Lamp, PT := T#500ms);
IF OffTimer.Q THEN
  Lamp := TRUE;
ELSIF OnTimer.Q OR NOT Enable THEN
  Lamp := FALSE;
END_IF;
END_PROGRAM`,
    ladder: `PROGRAM {name}
(* A lamp that blinks once a second while Enable is on, as a ladder.
   Rung 1: Enable and the lamp being off start OffTimer; after half a second it sets the lamp.
   Rung 2: the lamp being on starts OnTimer; after half a second it resets the lamp.
   Rung 3: without Enable the lamp is reset at once. *)
VAR_INPUT
  Enable : BOOL;
END_VAR
VAR_OUTPUT
  Lamp : BOOL;
END_VAR
VAR
  OffTimer : TON;
  OnTimer : TON;
END_VAR
LADDER
  |Enable| |/Lamp| OffTimer(IN, PT := T#500ms) (S Lamp);
  |Lamp| OnTimer(IN, PT := T#500ms) (R Lamp);
  |/Enable| (R Lamp);
END_LADDER
END_PROGRAM`,
  },
]

/** The template's code under the given PROGRAM name. */
export function templateCode(template: PlcTemplate, name: string, form: TemplateForm = 'text'): string {
  return (form === 'ladder' && template.ladder ? template.ladder : template.code).replaceAll('{name}', name)
}

/**
 * Add a template to the open program as a new PROGRAM with its instance on the default task, as one undo step for the
 * program and one for its code. Returns the PROGRAM's name, or why it could not be added.
 */
export function addTemplateProgram(store: EditorStore, template: PlcTemplate, form: TemplateForm = 'text'): { name: string } | { error: string } {
  const name = unusedName(store.getState().stProgram, template.baseName)
  const asLadder = form === 'ladder' && template.ladder !== undefined
  const why = commitProgramAddition(store, name, asLadder ? 'ladderProgram' : 'programPou')
  if (why !== null) return { error: why }
  const source = store.getState().stProgram
  const doc = parseDocument(source)
  const at = doc.blocks.findIndex((b) => (b.kind === 'programPou' || b.kind === 'program') && b.name === name)
  if (at < 0) return { error: 'The new program was not found' }
  doc.blocks[at] = { ...doc.blocks[at]!, text: templateCode(template, name, form) }
  store.commitProgram('Fill program ' + name + ' from a template', { source: flattenDocument(doc) })
  return { name }
}
