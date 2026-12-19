import { Effect, Schema, Stream } from 'effect'
import { Component, Mount, UiSchema } from 'effect/ui'
import { Html, HtmlCommand } from 'effect/ui/html'
import { classes } from '../../lib/styles/editable-text'
import { ActionIcon, type IconNode } from '../actions/index'
import { Input } from '../controls/index'

const Size = Schema.Literals(['small', 'middle', 'large'])
export type EditableTextSize = typeof Size.Type

const Variant = Schema.Literals(['borderless', 'outlined', 'filled'])
export type EditableTextVariant = typeof Variant.Type

// Lucide 1.94.0 icon data: PenLine (Edit3 alias), RotateCcw, Save.
const EditIcon: IconNode = [
  ['path', { d: 'M13 21h8' }],
  [
    'path',
    {
      d: 'M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z',
    },
  ],
]

const ResetIcon: IconNode = [
  ['path', { d: 'M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8' }],
  ['path', { d: 'M3 3v5h5' }],
]

const SubmitIcon: IconNode = [
  [
    'path',
    {
      d: 'M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z',
    },
  ],
  ['path', { d: 'M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7' }],
  ['path', { d: 'M7 3v4a1 1 0 0 0 1 1h7' }],
]

const Texts = Schema.Struct({
  edit: Schema.optional(Schema.String),
  reset: Schema.optional(Schema.String),
  submit: Schema.optional(Schema.String),
})

const Props = Schema.Struct({
  value: Schema.String,
  editing: Schema.optional(Schema.Boolean),
  showEditIcon: Schema.optional(Schema.Boolean),
  size: Schema.optional(Size),
  variant: Schema.optional(Variant),
  gap: Schema.optional(Schema.Number),
  placeholder: Schema.optional(Schema.String),
  label: Schema.optional(Schema.String),
  id: Schema.optional(Schema.String),
  maxLength: Schema.optional(Schema.Number),
  texts: Schema.optional(Texts),
})

const Model = Schema.Struct({
  editing: Schema.Boolean,
  draft: Schema.String,
  focusSeq: Schema.Number,
})

const Events = UiSchema.TaggedEnum({
  Changed: { value: Schema.String },
  ValueChanging: { value: Schema.String },
  EditingChanged: { editing: Schema.Boolean },
})

const Message = UiSchema.TaggedEnum({
  StartEdit: {},
  Input: { value: Schema.String },
  Reset: {},
  Submit: {},
  Cancel: {},
  SyncProps: {},
  Noop: {},
})

const EditButtonRef = Html.ref('EditableTextEditButton', 'button')

const FocusInput = Mount.make(
  'EditableTextFocusInput',
  { args: { seq: Schema.Number } },
  (node: HTMLElement, _args, changes) =>
    Stream.runForEach(changes, () => Effect.sync(() => node.querySelector('input')?.focus())).pipe(
      Effect.as(Component.noop),
    ),
)

/**
 * Lobe `EditableText`: displays inline text with an edit trigger, switching into an
 * auto-focused `Input` with dirty-state Reset and Submit actions, Enter/Escape shortcuts
 * that respect IME composition, and optional controlled `editing`.
 */
export const EditableText = Html.component({
  name: 'EditableText',
  props: Props,
  model: Model,
  message: Message,
  events: Events,
}).make({
  init: ({ props }) => ({
    editing: props.editing ?? false,
    draft: props.value,
    focusSeq: 0,
  }),
  onPropsChange: (next, prev) =>
    next.value !== prev.value || next.editing !== prev.editing ? Message.SyncProps() : undefined,
  update: {
    StartEdit: ($) =>
      $.evolve({ draft: $.props.value, editing: true }).emit(Events.EditingChanged({ editing: true })),
    Input: ($, { value }) => $.evolve({ draft: value }).emit(Events.ValueChanging({ value })),
    Reset: ($) =>
      $.evolve({
        draft: $.props.value,
        focusSeq: $.model.focusSeq + 1,
      }).emit(Events.ValueChanging({ value: $.props.value })),
    Submit: ($) => {
      const step = $.evolve({
        editing: $.props.editing === undefined ? false : $.model.editing,
      }).emit(Events.Changed({ value: $.model.draft }), Events.EditingChanged({ editing: false }))
      return $.props.showEditIcon === false
        ? step
        : step.run(HtmlCommand.focus(EditButtonRef, () => Message.Noop()))
    },
    Cancel: ($) => {
      const step = $.evolve({
        draft: $.props.value,
        editing: $.props.editing === undefined ? false : $.model.editing,
      }).emit(Events.EditingChanged({ editing: false }))
      return $.props.showEditIcon === false
        ? step
        : step.run(HtmlCommand.focus(EditButtonRef, () => Message.Noop()))
    },
    SyncProps: ($) => $.evolve({ draft: $.props.value, editing: $.props.editing ?? $.model.editing }),
    Noop: ($) => $.model,
  },
  view: (h, model) => {
    const {
      value,
      showEditIcon = true,
      size = 'small',
      variant = 'borderless',
      gap = 8,
      placeholder,
      label,
      id,
      maxLength,
      texts,
    } = h.props
    const editing = h.props.editing ?? model.editing
    const editText = texts?.edit ?? 'Edit'
    const resetText = texts?.reset ?? 'Reset'
    const submitText = texts?.submit ?? 'Submit'
    const dirty = model.draft !== value

    return h.div
      .class(classes.root, classes.sizes[size])
      .attrs({
        'data-editing': editing ? '' : undefined,
        'data-size': size,
        'data-variant': variant,
      })
      .style({ gap: `${gap}px` })
      .children(
        editing
          ? Input(h, {
              id,
              label,
              placeholder,
              maxLength,
              size: size === 'large' ? 'large' : 'middle',
              variant: variant === 'borderless' ? undefined : variant,
              value: model.draft,
              onUpdate: ({ value: next }) => Message.Input({ value: next }),
            })
              .class(Html.classNames('lobe-editable-text__input', size === 'small' && classes.inputSmall))
              .attrs({ 'data-size': size, 'data-variant': variant })
              .onMount(FocusInput({ seq: model.focusSeq }))
              .on(
                'keydown',
                ({ key, shift, composing, editable }) => {
                  if (composing) return undefined
                  if (key === 'Enter' && !shift && editable) return Message.Submit()
                  if (key === 'Escape') return Message.Cancel()
                  return undefined
                },
                { preventDefault: true },
              )
              .children(
                dirty
                  ? h.span.class('lobe-editable-text__actions').children(
                      ActionIcon(h, {
                        icon: ResetIcon,
                        size: 'small',
                        label: resetText,
                        title: resetText,
                        onClick: Message.Reset(),
                      }).on('mousedown', Message.Noop(), { preventDefault: 'always' }),
                      ActionIcon(h, {
                        icon: SubmitIcon,
                        size: 'small',
                        label: submitText,
                        title: submitText,
                        onClick: Message.Submit(),
                      })
                        .class('lobe-editable-text__submit')
                        .attr('data-variant', 'filled')
                        .on('mousedown', Message.Noop(), { preventDefault: 'always' }),
                    )
                  : h.span.class('lobe-editable-text__actions-empty'),
              )
          : [
              h.span.class('lobe-editable-text__text').children(value),
              showEditIcon &&
                ActionIcon(h, {
                  icon: EditIcon,
                  size: 'small',
                  label: editText,
                  title: editText,
                  onClick: Message.StartEdit(),
                })
                  .class('lobe-editable-text__edit')
                  .ref(EditButtonRef),
            ],
      )
  },
})
