import { Effect, Schema } from 'effect'
import { Command, UiSchema } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { ActionIcon, type IconNode } from '../actions/index'

// Lucide 1.94 (ISC): Copy, Check and X.
const copy: IconNode = [
  ['rect', { width: 14, height: 14, x: 8, y: 8, rx: 2, ry: 2 }],
  ['path', { d: 'M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2' }],
]
const check: IconNode = [['path', { d: 'M20 6 9 17l-5-5' }]]
const failed: IconNode = [['path', { d: 'M18 6 6 18M6 6l12 12' }]]

// Capture focus at fallback time: the user may have moved since the write started.
function fallback(content: string) {
  const focus = document.activeElement
  const selection = window.getSelection()
  const ranges = selection && Array.from({ length: selection.rangeCount }, (_, i) => selection.getRangeAt(i))
  const area = document.createElement('textarea')
  area.readOnly = true
  area.value = content
  area.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none'
  document.body.append(area)
  try {
    area.focus({ preventScroll: true })
    area.select()
    return document.execCommand('copy')
  } finally {
    area.remove()
    if (focus instanceof HTMLElement) focus.focus({ preventScroll: true })
    selection?.removeAllRanges()
    ranges?.forEach((range) => selection?.addRange(range))
  }
}

const message = UiSchema.TaggedEnum({
  Copy: {},
  Done: { ok: Schema.Boolean },
  Reset: { run: Schema.Number },
})
const events = UiSchema.TaggedEnum({ Copied: {}, Failed: {} })
const write = Command.make('CopyButton.Write', { args: { content: Schema.String } }, ({ content }) =>
  Effect.tryPromise(() => navigator.clipboard.writeText(content)).pipe(
    Effect.as(true),
    Effect.catch(() => Effect.try(() => fallback(content))),
    Effect.match({ onSuccess: (ok) => message.Done({ ok }), onFailure: () => message.Done({ ok: false }) }),
  ),
)
const reset = Command.make('CopyButton.Reset', { args: { run: Schema.Number }, mode: 'switch' }, ({ run }) =>
  Effect.as(Effect.sleep(2000), message.Reset({ run })),
)

/** Pass the current text as a prop. Copied fires only after a successful write. */
export const CopyButton = Html.component({
  name: 'CopyButton',
  props: Schema.Struct({
    content: Schema.String,
    title: Schema.optional(Schema.String),
    disabled: Schema.optional(Schema.Boolean),
    active: Schema.optional(Schema.Boolean),
    glass: Schema.optional(Schema.Boolean),
    size: Schema.optional(Schema.Literals(['small', 'middle', 'large'])),
    icon: Schema.optional(
      Schema.Array(
        Schema.Tuple([
          Schema.String,
          Schema.Record(Schema.String, Schema.Union([Schema.String, Schema.Number])),
        ]),
      ),
    ),
  }),
  model: Schema.Struct({
    state: Schema.Literals(['idle', 'pending', 'copied', 'failed']),
    run: Schema.Number,
  }),
  message,
  events,
}).make({
  init: () => ({ state: 'idle' as const, run: 0 }),
  update: {
    Copy: ($) =>
      $.props.disabled || $.model.state === 'pending'
        ? $.model
        : $.evolve({ state: 'pending', run: $.model.run + 1 }).run(write.make({ content: $.props.content })),
    Done: ($, { ok }) =>
      $.evolve({ state: ok ? 'copied' : 'failed' })
        .run(reset.make({ run: $.model.run }))
        .emit(ok ? events.Copied() : events.Failed()),
    Reset: ($, { run }) => (run === $.model.run ? $.evolve({ state: 'idle' }) : $.model),
  },
  view: (h, { state }) => {
    const { title = 'Copy', size, disabled, active, glass = true, icon = copy } = h.props
    const label = state === 'failed' ? 'Copy failed' : state === 'copied' ? 'Copied' : title
    return ActionIcon(h, {
      label,
      title: label,
      disabled,
      size,
      onClick: message.Copy(),
      icon: state === 'copied' ? check : state === 'failed' ? failed : icon,
    }).attrs({
      'data-copy-state': state,
      'data-active': active || state === 'copied' ? '' : undefined,
      'data-glass': glass ? '' : undefined,
      'aria-busy': state === 'pending' ? 'true' : undefined,
      'aria-disabled': state === 'pending' ? 'true' : undefined,
    })
  },
})
