# How this fork is designed

This fork (cityny/Open-Industry-Project, branch `mejoras`) is **not** the original project's design, and it does not follow
the original's roadmap. The original is a simulator you author in an editor and then run. The fork is a place to learn
and build industrial automation, so some decisions differ on purpose. Read this before merging from `upstream`, because
a merge can quietly undo them.

## Decisions

1. **Build and edit from pilot mode.** The original separates operating from editing: pilot mode only walks, uses
   devices and carries cargo, and "only authoring writes the document". In the fork the person walking in the first-person view
   can also place, move, delete and wire parts, so the same view is where they build and where they test.
   - The edit goes through the store's normal edit path, so each placement, move or delete is one undo step, autosave and
     the cloud save see it, and collaboration is not bypassed.
   - **Undo** in pilot mode: Ctrl+Z / Ctrl+Y, and on-screen undo and redo buttons.
   - **Inventory:** parts are chosen from a list (the inventory panel), not only from the editor's catalog dock.
   - The original's rule stays true for a *running* simulation: operating a device never writes a parameter.
     Build actions are separate, explicit actions.
2. **Magnet snapping for every part.** Any part dragged near another part's face is drawn flush to it, and can still be
   moved off. The original snaps only declared connectors and tiling parts.
3. **Translucent on-screen keys in pilot mode** (movement, use, build, undo) as a help layer, which can be hidden.
4. **Everything free.** Hosting is Cloudflare Pages and projects are in R2 + D1 (docs/cloud-storage.md).
5. **Educational vendor rule.** Product families may be named to say what a profile imitates (AGENTS.md "Vendor boundary").
   Nothing protected is copied. Repository visibility does not change this.
6. **A panel library of our own** (docs/panel-parts.md): cabinet, rail, CPU, I/O modules, pilot light, HMI.

## Where the fork differs in code

Keep this list current. A merge from upstream should be checked against it.

| Area | Files |
|---|---|
| Cloud save | `functions/api/cloud/`, `src/editor/cloud/`, `CloudProjectsOverlay.tsx` |
| PLC panel | `PlcOrganizer.tsx`, `PlcActionBar.tsx`, `PlcBlockTabs.tsx` |
| Panel parts | `examples/parts/{control-cabinet,din-rail,plc-cpu,io-module,pilot-light,hmi-panel}` |
| Deploy | `.github/workflows/deploy-fork.yml` |
| Magnet snap | `src/core/snap/snapFeatures.ts` (`SnapOptions.magnet`), `snapFace.ts`, `snapRest.ts`, `SNAP_MAGNET_THRESHOLD` in `core/types/base.ts` |
| Build from pilot mode | `controller/pilotBuild.ts`, `render/viewport/pilot.ts` (`onAction`, `setMenuOpen`), store `pilotBuild*`, `PilotBuildHud.tsx`, keymap `pilot.*` |
| Key overlay | `PilotBuildHud.tsx` (`PilotKeys`, `PilotHotbar`), styles in `viewport.css` |

## How building from the walk works

- **B** turns build mode on. **Tab** opens the inventory (the pointer is released so it can be clicked; Esc or Tab closes it
  without leaving pilot mode). Picking a part puts it in the hand and in the first free hotbar slot. **1-9** switch hand slots.
- The held part is previewed under the crosshair, with the magnet and the other snaps applied. **E** or a click places it,
  **R** turns it a quarter, **X** removes the part you look at, **V** takes its kind into your hand.
- **Ctrl+Z / Ctrl+Y** undo and redo, with the same history as the editor. The inventory also has Undo and Redo buttons.
- **H** hides the translucent key help. With build mode off, E keeps its walking job (use a device, carry cargo).
- The magnet is the editor's "Magnet (face snap)" toggle (Shift+N): any part is drawn flush to a neighbour's face within
  20 cm and can still be pulled away. Cargo is left out on purpose.
- **Moving a placed part:** aim at it and press **G**, or hold the click on it for 1.5 s (build mode on). It follows the crosshair;
  **E** or a click puts it down (one undo step), **X** deletes it, **B** cancels. **T** leaves the walk and selects the part so its
  settings open in the Inspector. The moved part starts from its default orientation and takes the wheel angle.
- **Turning the held part:** the mouse wheel, in 15 degree steps, the same each way. A part mounted on a surface turns about
  that surface's normal (its Z axis); on a floor it turns about the vertical.
- **Mounting panel gear:** parts in the Panel category (PLC CPU, I/O modules, breakers, the DIN rail ...) aimed at a wall, a
  cabinet's back plate or any near-vertical surface are seated back-first, flat on it, with their front facing out
  (`placement.ts` computePlacing, `surfaceAlignPose` with `spin`). On a floor they stand as usual. Holding Alt still does the
  explicit face snap for any part.
- **Naming signals:** a part placed from the walk gets its tags named (`<Part>_<n>`, `<Part>_<n>_<field>`) so its signals appear in the
  Watch panel at once. **K** turns that on or off (`autoWireParams` in `pilotBuild.ts`). Joining signals to a program stays in the PLC panel.
- Not done yet: a visual wiring tool from the walk.

## Understanding the line (first automation)

- **How a part and a program connect:** a tag field of the part (Inspector, Comms) holds the same name as a variable the program
  declares. That name match is the whole link. Industry practice is the same idea: a symbolic tag name (`Start`, `PB_Start`, `M1_Run`)
  stands for an address (`%I0.0` for an input, `%Q0.0` for an output); here the name is what matters and Assign I/O adds addresses.
- **First automation** (PLC panel > First automation): five one-click lines (start/stop a conveyor, conveyor that stops when backed
  up, count boxes, traffic light, blinking lamp). It places a PLC CPU part and the parts, names their tags, and adds the matching
  program as ladder or text (`program/assistant.ts`).
- **My line** (PLC panel): which parts are connected, which name a tag the program does not declare, which are not connected, and which
  program inputs and outputs no part uses. Each tag field has a pick-a-name list of the program tags that fit it (`program/lineStatus.ts`).
- **Cables:** every connected part gets a cable to the first PLC CPU part in the scene, drawn in the overlay pass and following the
  connection (`program/cables.ts`, `render/viewport/cableOverlay.ts`, `controller/cableSync.ts`). Blue: the part sends a signal to the
  program; amber: the program drives the part. Turn them off in My line. The program is not an object in the scene, so the CPU part is
  the controller's end of every cable.
- **Simple view:** the Inspector starts with only the signals, start state and face sections open (button in the filter row; a
  preference, default on). All settings brings back the usual folds.
- Not done: connecting by IP address. The simulator already talks to a real or simulated PLC over Modbus, S7 and others
  (PLC panel > connections); tying a part to a device by IP, with the cable following it, is the next step.

## Starter programs

The PLC panel's action bar has a **Templates** button: five small complete programs (start/stop, conveyor that stops when backed up,
traffic light, part counter, blinking lamp) with step-by-step comments. Adding one creates a PROGRAM with its instance on the default
task (`program/templates.ts`, `components/plc/PlcTemplates.tsx`). Every template is compiled by a test.
