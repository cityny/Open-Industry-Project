// HMI Panel - an operator touch-panel: a bezel and a screen showing a title and one live value. The value is read
// from a tag, so the screen follows the program. It is the 3D stand-in for an operator screen; a full screen editor
// (pages, buttons, bars) is a later step. Generic shapes drawn for this project. This is the part's source.

definePart({
  lamps: ['screen'],
  params: {
    title: { type: 'string', default: 'LINE 1', label: 'Title', group: 'Screen', desc: 'The heading across the top of the screen.' },
    caption: { type: 'string', default: 'Count', label: 'Value name', group: 'Screen', desc: 'The name shown before the live value.' },
    unit: { type: 'string', default: '', label: 'Unit', group: 'Screen', desc: 'Shown after the value, such as pcs or %.' },
    valueTag: { type: 'tag', dir: 'in', stType: 'DINT', default: '', label: 'Value tag', group: 'Comms', desc: 'The tag whose number the screen shows.' },
    powerTag: { type: 'tag', dir: 'in', stType: 'BOOL', default: '', label: 'Power tag (optional)', group: 'Comms', desc: 'When set, the screen is dark while this tag is FALSE.' },
  },
  step(ctx) {
    const on = ctx.params.powerTag && ctx.tagDriven(ctx.params.powerTag) ? ctx.readTag(ctx.params.powerTag) : true
    ctx.lamps.screen = on
    if (on) {
      const v = ctx.params.valueTag ? Math.round(ctx.readNumber(ctx.params.valueTag)) : 0
      ctx.display('reading', ctx.params.caption + ': ' + v + (ctx.params.unit ? ' ' + ctx.params.unit : ''))
    }
  },
})
