import { Effect, Fiber, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { ActionIconGroup, ButtonGroup } from 'effect-lobe-ui'
import { icons } from '../../../demo/icons'

const msg = UiSchema.TaggedEnum({ Pick: { value: Schema.String }, Toggle: { open: Schema.Boolean } })
const sample = Html.component({
  name: 'GroupSample',
  props: Schema.Struct({ actions: Schema.Boolean }),
  model: Schema.Struct({ open: Schema.Boolean, value: Schema.String, count: Schema.Number }),
  message: msg,
}).make({
  init: () => ({ open: false, value: '', count: 0 }),
  update: {
    Toggle: ($, { open }) => $.evolve({ open }),
    Pick: ($, { value }) => $.evolve({ value, count: $.model.count + 1 }),
  },
  view: (h, { value, count, open }) => {
    const items = [
      { key: 'edit', icon: icons.pencil, label: 'Edit' },
      { key: 'search', icon: icons.search, label: 'Search', disabled: true },
      { key: 'delete', icon: icons.trash, label: 'Delete', danger: true },
    ]
    const onActionClick = (value: string) => msg.Pick({ value })
    return h.div
      .class('button-demo')
      .style({ alignItems: 'center' })
      .children(
        h.props.actions
          ? [
              ActionIconGroup(h, {
                items,
                onActionClick,
                menu: {
                  label: 'More',
                  items: [{ key: 'save', label: 'Save' }],
                  open,
                  onOpenChange: (open) => msg.Toggle({ open }),
                },
              }),
              ActionIconGroup(h, {
                items,
                onActionClick,
                variant: 'outlined',
                horizontal: false,
                disabled: true,
              }),
            ]
          : ButtonGroup(h, {
              props: {
                label: 'View',
                defaultValue: 'Day',
                options: ['Day', { value: 'Week', disabled: true }, { value: 'month', label: 'Month' }],
              },
              onEmit: { Picked: ({ value }) => msg.Pick({ value }) },
            }),
        h.output.children(count ? `${value} (${count})` : ''),
      )
  },
})
const fiber = Effect.runFork(
  Layer.launch(
    Layer.merge(
      BrowserHost.mount(sample, { actions: false }, document.querySelector('#ButtonGroup .effect')!),
      BrowserHost.mount(sample, { actions: true }, document.querySelector('#ActionIconGroup .effect')!),
    ),
  ),
)
if (import.meta.hot) {
  import.meta.hot.accept()
  import.meta.hot.dispose(() => Effect.runPromise(Fiber.interrupt(fiber)))
}
