# Panel parts (fork)

Parts for building a control panel in the scene: a cabinet, a mounting rail, a CPU, I/O modules, pilot lights and an operator
panel. They are in the **Panel** catalog tab. Each is a generic drawing made for this project (boxes, cylinders and labels), not a copy of any maker's housing.
The fork is educational, so a part's description may say what product family it imitates in behaviour. Its drawing stays our own.

| Part | Id | What it does |
|---|---|---|
| Control Cabinet | `oip.control-cabinet` | Enclosure with a hinged door (Use opens it). Width, height and depth are params. A tag publishes whether the door is open. |
| DIN Rail | `oip.din-rail` | The 35 mm mounting rail. Length is a param. |
| PLC CPU | `oip.plc-cpu` | Controller body with RUN, STOP and ERROR lamps, lit from two tags. It does not run the program. |
| I/O Module | `oip.io-module` | Eight channel lamps from one DINT bitmask tag. `firstBit` picks which eight bits. |
| Pilot Light | `oip.pilot-light` | Panel indicator lamp from a BOOL tag. It can flash, and Use is a lamp test. |
| HMI Panel | `oip.hmi-panel` | Bezel and screen with a title, up to four live readouts (name, tag, unit), two status lamps, a blinking alarm lamp and an optional power tag. A free-form screen editor is a later step. |
| Circuit Breaker | `oip.circuit-breaker` | One-pole breaker. Use flips the lever; a tag reads closed; a trip tag from the program throws it open until it is switched on by hand. |
| Contactor | `oip.contactor` | Coil tag pulls the armature in (short pull-in and drop-out delays) and lights the coil lamp; a contact tag reads closed. |
| Power Supply 24 V | `oip.power-supply` | OK lamp and an output-OK tag; Use switches it, Fault drops the output. |
| Selector Switch | `oip.selector-switch` | Two or three positions, Use turns it, an INT tag publishes the position. |
| Motor Drive | `oip.motor-drive` | Run, speed (Hz) and fault tags; the output frequency ramps and shows on its display; running and frequency tags go back to the program. It does not turn a motor by itself. |

Sources are in `examples/parts/<dir>/part.js` with shared helpers in `examples/parts/_shared/panelGear.js`. After editing one, run
`npm run build-parts -- <dir>`, then `npm run parts:record` (it needs a browser for the catalog pictures). Adding parts changes the
snap and census golden tables on purpose; regenerate them with `-u`.
