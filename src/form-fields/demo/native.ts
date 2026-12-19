import { Effect, Fiber, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { Input } from 'effect/ui/kit'
import { FormDivider, FormField, FormGroup, FormTitle } from 'effect-lobe-ui'

const Change = UiSchema.TaggedEnum({ Edited: { value: Schema.String }, Toggled: { active: Schema.Boolean } })
const Demo = Html.component({
  name: 'FormFieldsDemo',
  props: Schema.Struct({ row: Schema.String }),
  model: Schema.Struct({ value: Schema.String, active: Schema.Boolean }),
  message: Change,
}).make({
  init: () => ({ value: 'Atlas', active: false }),
  update: {
    Edited: ($, { value }) => $.evolve({ value }),
    Toggled: ($, { active }) => $.evolve({ active }),
  },
  view: (h, { value, active }) => {
    switch (h.props.row) {
      case 'FormTitle':
        return FormTitle(h, { avatar: '✦', title: 'Workspace', tag: 'New', desc: 'Shared preferences' })
      case 'FormDivider':
        return FormDivider(h)
      case 'FormField':
        return h.div(
          FormField(h, {
            label: 'Name',
            name: 'name',
            desc: 'Required',
            required: true,
            minWidth: 160,
            error: Schema.is(Schema.NonEmptyString)(value) ? undefined : 'Enter a name',
            children: (control) =>
              Input(h, {
                element: control(h.input),
                props: { value },
                onUpdate: ({ value }) => Change.Edited({ value }),
              }),
          }),
          FormField(h, {
            label: 'Hidden',
            hidden: true,
            divider: true,
            children: (control) => control(h.input),
          }),
          FormField(h, {
            name: 'code',
            label: 'Code',
            layout: 'vertical',
            disabled: true,
            divider: true,
            variant: 'outlined',
            children: (control) => control(h.input).attr('value', 'AT-01'),
          }),
        )
      case 'FormGroup':
        return FormGroup(h, {
          variant: 'outlined',
          title: 'Details',
          desc: 'Optional',
          extra: h.button
            .attr('type', 'button')
            .on('click', Change.Toggled({ active: !active }))
            .children(active ? 'Enable' : 'Disable'),
          children: FormField(h, {
            name: 'note',
            label: 'Note',
            disabled: active,
            children: (control) => control(h.input),
          }),
        })
      case 'Controlled':
        return FormGroup(h, {
          variant: 'filled',
          title: 'Appearance',
          active,
          onCollapse: (active) => Change.Toggled({ active }),
          children: 'System theme',
        })
      default:
        return FormGroup(h, {
          title: 'General',
          children: [FormDivider(h, { visible: false }), 'Default settings'],
        })
    }
  },
})

export function mount() {
  const fibers = Array.from(document.querySelectorAll('section .effect'), (slot) =>
    Effect.runFork(Layer.launch(BrowserHost.mount(Demo, { row: slot.parentElement!.id }, slot))),
  )
  if (import.meta.hot) {
    import.meta.hot.accept((next) => next?.mount())
    import.meta.hot.dispose(() => Effect.runPromise(Fiber.interruptAll(fibers)))
  }
}
