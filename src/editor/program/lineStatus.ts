// "My line": the state of the connections at a glance (docs/fork-design.md). A part is connected to the program when the tag
// name in one of its tag fields is a name the program declares: that match is the whole link in this simulator. This reads the
// scene's parts and the program text and says which parts are connected, which name a tag the program does not declare, which
// are not connected at all, and which program inputs and outputs no part uses. Pure, so it is tested without the editor.

import { deviceTags } from '../../plc'
import { listTags } from '../../plc/tags'
import type { DeviceTagField, TaggedPart } from '../../plc'

/** the PLC CPU part stands for the controller itself, so it is not a device to connect to it */
export const CPU_PACKAGE = 'oip.plc-cpu'

/** ok: names a declared tag. bare: names one, but the program has several programs, so it needs the program's name (Blinker.Enable). unknown: not declared. */
export type FieldState = 'ok' | 'empty' | 'unknown' | 'bare'
export type DeviceState = 'connected' | 'unconnected' | 'unknown'

export interface LineField {
  key: string
  label: string
  value: string
  /** the program side of the part's direction: a tag the part reads is the program's VAR_OUTPUT */
  section: DeviceTagField['section']
  type: DeviceTagField['type']
  state: FieldState
  /** program tags that fit this field (right direction, compatible type), to pick from: qualified (Program.Name) when the program has several programs */
  options: string[]
  /** for a bare name that exactly one program declares: the qualified name that fixes it */
  fix?: string
}

export interface LineDevice {
  id: string
  name: string
  kind: string
  state: DeviceState
  fields: LineField[]
}

export interface LineTag {
  name: string
  section: 'VAR_INPUT' | 'VAR_OUTPUT'
  type: string
  /** the POU that declares it */
  program: string
  used: boolean
}

/** the tag fields to rewrite so each names its program: every bare name that exactly one program declares */
export function qualifyFixes(s: LineStatus): { id: string; key: string; value: string }[] {
  return s.devices.flatMap((d) => d.fields.filter((f) => f.state === 'bare' && f.fix !== undefined).map((f) => ({ id: d.id, key: f.key, value: f.fix! })))
}

export interface LineStatus {
  devices: LineDevice[]
  tags: LineTag[]
  counts: { parts: number; connected: number; unconnected: number; unknown: number; unusedTags: number }
}

/** the last name of a dotted reference: `Line.Start` and `Start` are the same signal for matching */
const bare = (name: string): string => (name.includes('.') ? name.slice(name.lastIndexOf('.') + 1) : name).toUpperCase()

export function lineStatus(parts: readonly TaggedPart[], source: string): LineStatus {
  const rows = listTags(source)
  const known = new Set(rows.map((r) => r.name.toUpperCase()))
  const program: { name: string; section: 'VAR_INPUT' | 'VAR_OUTPUT'; type: string; program: string }[] = []
  for (const r of rows) {
    if (r.scope.kind !== 'pou' || (r.section !== 'VAR_INPUT' && r.section !== 'VAR_OUTPUT')) continue
    program.push({ name: r.name, section: r.section, type: r.type.toUpperCase(), program: r.scope.name })
  }
  const programs = new Set(program.map((t) => t.program.toUpperCase()))
  const multi = programs.size > 1
  const qualified = (t: { program: string; name: string }): string => (multi ? t.program + '.' + t.name : t.name)
  const qualifiedKnown = new Set(program.map((t) => (t.program + '.' + t.name).toUpperCase()))
  const fits = (f: DeviceTagField, t: { section: string; type: string }): boolean => (f.section === null || f.section === t.section) && (f.type === null || t.type === f.type || (f.type === 'DINT' && t.type === 'INT') || (f.type === 'INT' && t.type === 'DINT'))

  const used = new Set<string>()
  const devices: LineDevice[] = deviceTags(parts.filter((p) => p.packageId !== CPU_PACKAGE)).map((d) => {
    const fields: LineField[] = d.fields.map((f) => {
      const value = f.value.trim()
      const dotted = value.includes('.')
      const matches = program.filter((t) => t.name.toUpperCase() === bare(value) && fits(f, t))
      const state: FieldState = value === '' ? 'empty' : dotted ? (qualifiedKnown.has(value.toUpperCase()) || known.has(bare(value)) ? 'ok' : 'unknown') : known.has(value.toUpperCase()) ? (multi ? 'bare' : 'ok') : 'unknown'
      if (value !== '' && state !== 'bare') used.add(dotted ? value.toUpperCase() : bare(value))
      const fix = state === 'bare' && matches.length === 1 ? qualified(matches[0]!) : undefined
      return { key: f.key, label: f.label, value, section: f.section, type: f.type, state, options: program.filter((t) => fits(f, t)).map(qualified), ...(fix !== undefined ? { fix } : {}) }
    })
    const set = fields.filter((f) => f.state !== 'empty')
    const state: DeviceState = fields.some((f) => f.state === 'unknown' || f.state === 'bare') ? 'unknown' : set.length > 0 ? 'connected' : 'unconnected'
    return { id: d.id, name: d.name, kind: d.kind, state, fields }
  })
  const tags: LineTag[] = program.map((t) => ({ ...t, used: used.has((t.program + '.' + t.name).toUpperCase()) || (!multi && used.has(t.name.toUpperCase())) }))
  const count = (s: DeviceState): number => devices.filter((d) => d.state === s).length
  return { devices, tags, counts: { parts: devices.length, connected: count('connected'), unconnected: count('unconnected'), unknown: count('unknown'), unusedTags: tags.filter((t) => !t.used).length } }
}
