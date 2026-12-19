import { Effect } from 'effect'
import { Email, makeAsyncForm as AsyncForm } from './form'

export const AsyncFormDemo = AsyncForm({
  label: 'Email',
  description:
    'Simulated service: taken@example.com is already registered. Submit retry@example.com to fail once, then choose Retry.',
  schema: Email,
  invalidMessage: 'Enter a valid email address.',
  validate: (email) =>
    email.toLowerCase() === 'taken@example.com'
      ? Effect.fail('This email is already registered.').pipe(Effect.delay('600 millis'))
      : Effect.sleep('150 millis'),
  submit: (email, attempt) => {
    const result =
      email.toLowerCase() === 'retry@example.com' && attempt === 1
        ? Effect.fail('Service unavailable. Please retry.')
        : Effect.succeed(`Submitted ${email} on attempt ${attempt}.`)
    return result.pipe(Effect.delay('600 millis'))
  },
})
