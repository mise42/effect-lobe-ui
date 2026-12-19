import { Effect } from 'effect'
import { AsyncSelect } from './async-select'

const colors = ['Amber', 'Coral', 'Jade', 'Indigo', 'Violet'].map(
  (label) => ({ value: label.toLowerCase(), label }),
)

export const MultiDemo = AsyncSelect('Search colors', (query, retry) => {
  const term = query.trim().toLowerCase()
  return Effect.gen(function* () {
    yield* Effect.sleep(term === 'a' ? '900 millis' : '200 millis')
    if (term === 'jade' && !retry) return yield* Effect.fail('Color lookup failed')
    return colors.filter(({ label }) => label.toLowerCase().includes(term))
  })
})
