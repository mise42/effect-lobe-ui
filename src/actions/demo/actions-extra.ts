import { Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { Popover } from 'effect-lobe-ui'

// Additional native-only Popover options outside the comparison matrix.
const Option = Schema.Literals(['hover', 'disabled', 'noFocus', 'input'])
const ExtraMessage = UiSchema.TaggedEnum({ SetOpen: { option: Option, open: Schema.Boolean } })

export const PopoverOptionsDemo = Html.component({
  name: 'PopoverOptionsDemo',
  model: Schema.Struct({
    hover: Schema.Boolean,
    disabled: Schema.Boolean,
    noFocus: Schema.Boolean,
    input: Schema.Boolean,
  }),
  message: ExtraMessage,
}).make({
  init: () => ({ hover: false, disabled: false, noFocus: false, input: false }),
  update: { SetOpen: ($, { option, open }) => $.evolve({ [option]: open }) },
  view: (h, model) => {
    const setInputOpen = (open: boolean) => ExtraMessage.SetOpen({ option: 'input', open })
    const sample = (
      option: typeof Option.Type,
      text: string,
      options: { triggerAction: 'click' | 'hover'; disabled?: boolean; initialFocus?: boolean },
    ) =>
      h.div
        .class('popover-option')
        .attr('data-option', option)
        .children(
          Popover(h, {
            ...options,
            key: option,
            open: model[option],
            onOpenChange: (open) => ExtraMessage.SetOpen({ option, open }),
            placement: 'bottomLeft',
            trigger: h.button.attr('type', 'button').children(text),
            content: [
              h.p
                .class('popover-demo-body')
                .children(`${text} content `, h.button.attr('type', 'button').children('Inside')),
            ],
          }),
          h.output.children(String(model[option])),
        )
    return h.div
      .class('popover-options-demo')
      .children(
        sample('hover', 'Hover', { triggerAction: 'hover' }),
        sample('disabled', 'Disabled', { triggerAction: 'click', disabled: true }),
        sample('noFocus', 'No focus', { triggerAction: 'click', initialFocus: false }),
        h.div.class('popover-option').children(
          h.input
            .attrs({
              id: 'query',
              placeholder: 'Search',
              'aria-label': 'Search',
              'aria-expanded': model.input ? 'true' : 'false',
              'aria-controls': model.input ? 'suggestions' : undefined,
              role: 'combobox',
              'aria-haspopup': 'dialog',
            })
            .on('click', setInputOpen(true))
            .on('keydown', ({ key, composing }) => key === 'ArrowDown' && !composing ? setInputOpen(true) : undefined),
          Popover(h, {
            key: 'input',
            anchor: 'query',
            id: 'suggestions',
            open: model.input,
            onOpenChange: setInputOpen,
            initialFocus: false,
            finalFocus: false,
            placement: 'bottomLeft',
            contentStyle: { width: 'var(--anchor-width)' },
            content: [h.button.attr('type', 'button').children('Recent searches')],
          }),
          h.input.attrs({ placeholder: 'Other field', 'aria-label': 'Other field' }),
        ),
      )
  },
})
