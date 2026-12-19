import type { View } from 'effect/ui'
import type { Html } from 'effect/ui/html'
import { Form as KitForm, type FormEvents } from 'effect/ui/kit'

export function Form<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly fields: View.Input<Msg>
    readonly footer?: View.Input<Msg>
    readonly onSubmit: (event: FormEvents) => Msg
  },
) {
  return KitForm(h, {
    onEmit: options.onSubmit,
    view: (form) => form.root(h.form.class('effect-lobe-form')).children(options.fields, options.footer),
  })
}
