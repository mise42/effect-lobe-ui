import { DateTime, Option, Schema } from 'effect'
import { UiSchema, Validation } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { Field, fieldValidationProps, Input as FieldInput } from 'effect/ui/kit'
import {
  Button,
  Input,
  Select as makeSelect,
  DropdownMenu as makeDropdownMenu,
  DatePicker,
  Modal,
  Table,
} from 'effect-lobe-ui'
import { Email, SignupForm } from './form'

const ButtonMessage = UiSchema.TaggedEnum({ Save: {}, Cancel: {} })

export const ButtonDemo = Html.component({
  name: 'ButtonDemo',
  model: Schema.Struct({ saved: Schema.Boolean }),
  message: ButtonMessage,
}).make({
  init: () => ({ saved: false }),
  update: {
    Save: ($) => $.evolve({ saved: true }),
    Cancel: ($) => $.evolve({ saved: false }),
  },
  view: (h, model) =>
    h.div.class('button-demo').children(
      Button(h, {
        label: model.saved ? 'Saved' : 'Save',
        variant: 'primary',
        onPress: ButtonMessage.Save(),
      }),
      Button(h, { label: 'Cancel', onPress: ButtonMessage.Cancel() }),
      Button(h, { label: 'Locked', disabled: true }),
    ),
})

const InputMessage = UiSchema.TaggedEnum({ Edited: { value: Schema.String } })

export const InputDemo = Html.component({
  name: 'InputDemo',
  model: Schema.Struct({ value: Schema.String }),
  message: InputMessage,
}).make({
  init: () => ({ value: '' }),
  update: {
    Edited: ($, { value }) => $.evolve({ value }),
  },
  view: (h, model) =>
    Input(h, {
      value: model.value,
      placeholder: 'Project name',
      onUpdate: ({ value }) => InputMessage.Edited({ value }),
    }),
})
export const SelectDemo = makeSelect(
  'Team',
  [
    { value: 'design', label: 'Design' },
    { value: 'engineering', label: 'Engineering' },
    { value: 'research', label: 'Research' },
  ],
  'design',
)

const actions = [
  { value: 'duplicate', label: 'Duplicate' },
  { value: 'archive', label: 'Archive' },
]
const Menu = makeDropdownMenu('Actions', actions)
const MenuMessage = UiSchema.TaggedEnum({ Picked: { value: Schema.String } })
export const DropdownMenuDemo = Html.component({
  name: 'DropdownMenuDemo',
  model: Schema.Struct({ value: Schema.String }),
  message: MenuMessage,
}).make({
  init: () => ({ value: '' }),
  update: { Picked: ($, { value }) => $.evolve({ value }) },
  view: (h, { value }) =>
    h.div
      .class('choice-root')
      .children(
        Menu(h, { props: {}, onEmit: { Picked: ({ value }) => MenuMessage.Picked({ value }) } }),
        value && h.output(actions.find((item) => item.value === value)?.label),
      ),
})

const DateValue = Schema.NullOr(Schema.DateTimeUtc)
const Changes = UiSchema.TaggedEnum({ Picked: { date: DateValue } })
export const DatePickerDemo = Html.component({
  name: 'DatePickerDemo',
  model: Schema.Struct({ value: DateValue, today: Schema.DateTimeUtc }),
  message: Changes,
}).make({
  init: () => ({
    value: DateTime.makeUnsafe('2026-06-18'),
    today: DateTime.removeTime(DateTime.setZone(DateTime.nowUnsafe(), DateTime.zoneMakeLocal())),
  }),
  update: { Picked: ($, { date }) => $.evolve({ value: date }) },
  view: (h, model) =>
    DatePicker(h, {
      props: { ...model, label: 'Date' },
      onEmit: { Picked: ({ date }) => Changes.Picked({ date }) },
    }),
})
const Signup = Validation.make({
  email: {
    required: 'Email is required.',
    rules: [Validation.Rule.fromSchema(Email, 'Enter a valid email address.')],
  },
})

const Message = UiSchema.TaggedEnum({
  Edited: { value: Schema.String },
  Submitted: {},
})

export const FormDemo = Html.component({
  name: 'FormDemo',
  model: Schema.Struct({ form: Signup.State, success: Schema.Boolean }),
  message: Message,
}).make({
  init: () => ({ form: Signup.init({ email: '' }), success: false }),
  update: {
    Edited: ($, { value }) => ({ form: Signup.change($.model.form, 'email', value), success: false }),
    Submitted: ($) => {
      const form = Signup.submit($.model.form)
      return { form, success: Option.isSome(Signup.validate(form).value) }
    },
  },
  view: (h, model) => {
    const { email } = Signup.validate(model.form).fields
    return SignupForm(h, {
      onSubmit: () => Message.Submitted(),
      success: model.success ? 'Submitted successfully.' : undefined,
      fields: Field(h, {
        props: fieldValidationProps(email),
        view: (field) =>
          field.root(h.div.class('lobe-form-field')).children(
            field.label(h.label).children('Email'),
            FieldInput(h, {
              element: field.control(h.input),
              props: { value: email.value },
              onUpdate: ({ value }) => Message.Edited({ value }),
            })
              .class('lobe-form-input')
              .attrs({
                name: 'email',
                type: 'email',
                autocomplete: 'email',
                placeholder: 'you@example.com',
                required: '',
              }),
            field
              .error(h.div.class('lobe-form-error'))
              ?.children(email._tag === 'Invalid' && email.errors[0]),
          ),
      }),
    })
  },
})
export const ModalDemo = Html.component({
  name: 'ModalDemo',
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    Modal(h, {
      props: {
        title: 'Publish project?',
        description: 'Your team will see this version.',
        confirmText: 'Publish',
      },
      onEmit: { Cancelled: () => undefined, Confirmed: () => undefined },
    }),
})

export const TableDemo = Html.component({
  name: 'TableDemo',
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    Table(h, {
      props: {
        columns: [{ title: 'Project' }, { title: 'Owner' }, { title: 'Tasks', sortable: true }],
        rows: [
          { Project: 'Atlas', Owner: 'Mia', Tasks: 12 },
          { Project: 'Orbit', Owner: 'Leo', Tasks: 8 },
          { Project: 'Nova', Owner: 'Ava', Tasks: 24 },
        ],
      },
    }),
})
