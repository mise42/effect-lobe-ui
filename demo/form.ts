import { Effect, Schema } from 'effect'
import { Command, UiSchema, type View } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { Field, type FormEvents, Input } from 'effect/ui/kit'
import { Button, Form } from 'effect-lobe-ui'
import './form.css'

export function SignupForm<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly fields: View.Input<Msg, never>
    readonly onSubmit: (event: FormEvents) => Msg
    readonly submitLabel?: string
    readonly submitDisabled?: boolean
    readonly submitError?: string
    readonly success?: string | undefined
  },
) {
  return Form(h, {
    onSubmit: options.onSubmit,
    fields: options.fields,
    footer: [
      Button(h, {
        label: options.submitLabel ?? 'Submit',
        htmlType: 'submit',
        variant: 'primary',
        disabled: options.submitDisabled,
      }).class('lobe-form-submit'),
      options.submitError &&
        h.div.class('lobe-form-error').attr('role', 'alert').children(options.submitError),
      options.success && h.div.class('lobe-form-success').attr('role', 'status').children(options.success),
    ],
  })
}

export const Email = Schema.String.check(
  Schema.isPattern(/^[^\s@.]+(?:\.[^\s@.]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i),
)

const request = { value: Schema.String, revision: Schema.Number }
const model = Schema.Struct({
  ...request,
  phase: Schema.Literals(['idle', 'invalid', 'checking', 'waiting', 'ready', 'saving', 'failed', 'saved']),
  feedback: Schema.String,
  attempt: Schema.Number,
})
const message = UiSchema.TaggedEnum({
  Edited: { value: Schema.String },
  Submitted: {},
  Checked: { revision: Schema.Number, error: Schema.NullOr(Schema.String) },
  Finished: { revision: Schema.Number, ok: Schema.Boolean, feedback: Schema.String },
})

/** A single text field. Effects return user-facing messages; attempts start at one for each edit. */
export function makeAsyncForm(options: {
  readonly label: string
  readonly description: string
  readonly schema: Schema.Schema<string>
  readonly invalidMessage: string
  readonly validate: (value: string) => Effect.Effect<void, string>
  readonly submit: (value: string, attempt: number) => Effect.Effect<string, string>
}) {
  const valid = Schema.is(options.schema)
  const check = Command.make('AsyncForm.Check', { args: request, mode: 'switch' }, ({ value, revision }) =>
    options.validate(value).pipe(
      Effect.delay('200 millis'),
      Effect.match({
        onFailure: (error) => message.Checked({ revision, error }),
        onSuccess: () => message.Checked({ revision, error: null }),
      }),
    ),
  )
  const save = Command.make(
    'AsyncForm.Save',
    { args: { ...request, attempt: Schema.Number } },
    ({ value, revision, attempt }) =>
      options.submit(value, attempt).pipe(
        Effect.match({
          onFailure: (feedback) => message.Finished({ revision, feedback, ok: false }),
          onSuccess: (feedback) => message.Finished({ revision, feedback, ok: true }),
        }),
      ),
  )

  return Html.component({ name: 'AsyncForm', model, message }).make({
    init: () => ({ value: '', revision: 0, attempt: 0, phase: 'idle', feedback: '' }),
    update: {
      Edited: ($, { value }) => {
        if (value === $.model.value) return $.model
        const revision = $.model.revision + 1
        const next = $.evolve({ value, revision, attempt: 0, feedback: '' })
        if (!valid(value))
          return next
            .evolve({ phase: 'invalid', feedback: options.invalidMessage })
            .run(Command.interrupt(check))
        return next.evolve({ phase: 'checking' }).run(check.make({ value, revision }))
      },
      Submitted: ($) => {
        const { phase, value, revision, attempt } = $.model
        switch (phase) {
          case 'idle':
          case 'invalid':
            if (!valid(value)) return $.evolve({ phase: 'invalid', feedback: options.invalidMessage })
            return $.evolve({ phase: 'waiting' }).run(check.make({ value, revision }))
          case 'checking':
            return $.evolve({ phase: 'waiting' })
          case 'ready':
          case 'failed':
            return $.evolve({ phase: 'saving', attempt: attempt + 1 }).run(
              save.make({ value, revision, attempt: attempt + 1 }),
            )
          default:
            return $.model
        }
      },
      Checked: ($, { revision, error }) => {
        if (revision !== $.model.revision) return $.model
        if (error !== null) return $.evolve({ phase: 'invalid', feedback: error })
        if ($.model.phase === 'waiting') {
          return $.evolve({ phase: 'saving', attempt: 1 }).run(
            save.make({ value: $.model.value, revision, attempt: 1 }),
          )
        }
        return $.evolve({ phase: 'ready' })
      },
      Finished: ($, { revision, ok, feedback }) =>
        revision !== $.model.revision ? $.model : $.evolve({ phase: ok ? 'saved' : 'failed', feedback }),
    },
    view: (h, { phase, value, feedback }) => {
      const checking = phase === 'checking' || phase === 'waiting'
      return SignupForm(h, {
        onSubmit: () => message.Submitted(),
        submitDisabled: phase === 'waiting' || phase === 'saving' || phase === 'saved',
        submitLabel: phase === 'saving' ? 'Submitting…' : phase === 'failed' ? 'Retry' : 'Submit',
        submitError: phase === 'failed' ? feedback : undefined,
        success: phase === 'saved' ? feedback : undefined,
        fields: Field(h, {
          props: { invalid: phase === 'invalid', described: true },
          view: (field) =>
            field.root(h.div.class('lobe-form-field')).children(
              field.label(h.label).children(options.label),
              Input(h, {
                element: field.control(h.input),
                props: { value },
                onUpdate: ({ value }) => message.Edited({ value }),
              })
                .class('lobe-form-input')
                .attr('aria-busy', checking ? 'true' : undefined),
              field.description(h.div.class('lobe-form-hint')).children(options.description),
              field.error(h.div.class('lobe-form-error'))?.children(feedback),
              h.div
                .attr('role', 'status')
                .children(checking ? 'Checking…' : phase === 'ready' ? 'Available' : ''),
            ),
        }),
      })
    },
  })
}
