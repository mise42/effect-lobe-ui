import { Effect, Fiber, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { ContextMenuHost, ContextMenuTrigger, type ContextMenuItem } from 'effect-lobe-ui'
import { icons } from '../../../demo/icons'

const msg = UiSchema.TaggedEnum({
  Open: { id: Schema.String },
  Close: {},
  Pick: { key: Schema.String, checked: Schema.optional(Schema.Boolean) },
})
const sample = Html.component({
  name: 'ContextSample',
  model: Schema.Struct({
    id: Schema.NullOr(Schema.String),
    count: Schema.Number,
    value: Schema.String,
    grid: Schema.Boolean,
    snap: Schema.Boolean,
  }),
  message: msg,
}).make({
  init: () => ({ id: null, count: 0, value: '', grid: true, snap: false }),
  update: {
    Open: ($, { id }) => $.evolve({ id }),
    Close: ($) => $.evolve({ id: null }),
    Pick: ($, { key, checked }) =>
      $.evolve({
        count: $.model.count + 1,
        value: key,
        grid: key === 'grid' ? !!checked : $.model.grid,
        snap: key === 'snap' ? !!checked : $.model.snap,
      }),
  },
  view: (h, { id, count, value, grid, snap }) => {
    const items: readonly ContextMenuItem[] = [
      { key: 'edit', label: 'Edit', icon: icons.pencil, extra: 'E' },
      { key: 'copy', label: 'Copy', disabled: true },
      {
        type: 'group',
        key: 'view',
        label: 'View',
        children: [
          { type: 'checkbox', key: 'grid', label: 'Show grid', checked: grid },
          { type: 'switch', key: 'snap', label: 'Snap', checked: snap },
        ],
      },
      { type: 'divider' },
      { key: 'delete', label: 'Delete', danger: true, icon: icons.trash },
    ]
    return ContextMenuHost(h, {
      triggerId: id,
      items,
      label: 'Actions',
      header: id,
      footer: 'Esc to close',
      onOpen: (id) => msg.Open({ id }),
      onClose: msg.Close(),
      onPick: (key, checked) => msg.Pick({ key, checked }),
      view: (host) =>
        h.div
          .class('areas')
          .children(
            ...['Canvas', 'Layer', 'Disabled'].map((name) =>
              ContextMenuTrigger(h, host, {
                id: name,
                className: 'area',
                disabled: name === 'Disabled',
                children: name,
              }),
            ),
            h.output.children(count ? `${value} (${count})` : ''),
          ),
    })
  },
})
const fiber = Effect.runFork(Layer.launch(BrowserHost.mount(sample, {}, document.querySelector('.effect')!)))
if (import.meta.hot) {
  import.meta.hot.accept()
  import.meta.hot.dispose(() => Effect.runPromise(Fiber.interrupt(fiber)))
}
