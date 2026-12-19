import { Effect, Schema } from 'effect'
import { Command, UiSchema } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { Combobox } from 'effect/ui/kit'
import './multi.css'

const options = Schema.Array(Schema.Struct({ value: Schema.String, label: Schema.String }))
const model = Schema.Struct({
  open: Schema.Boolean,
  query: Schema.String,
  status: Schema.Literals(['loading', 'ready', 'failed']),
  results: options,
  selected: options,
})
const message = UiSchema.TaggedEnum({
  SetOpen: { open: Schema.Boolean },
  Search: { query: Schema.String, retry: Schema.Boolean },
  Loaded: { results: options },
  Failed: {},
  Pick: { values: Schema.Array(Schema.String) },
})
const events = UiSchema.TaggedEnum({ Picked: { values: Schema.Array(Schema.String) } })

/** Search receives an empty query for the initial list. Values must be stable, unique IDs. */
export function AsyncSelect(
  label: string,
  search: (query: string, retry: boolean) => Effect.Effect<typeof options.Type, unknown>,
  initial: typeof options.Type = [],
) {
  // Switch interrupts the previous search for this instance and drops its response.
  const load = Command.make(
    'AsyncSelect.Search',
    { args: { query: Schema.String, retry: Schema.Boolean }, mode: 'switch' },
    ({ query, retry }) =>
      search(query, retry).pipe(
        Effect.match({
          onSuccess: (results) => message.Loaded({ results }),
          onFailure: () => message.Failed(),
        }),
      ),
  )

  return Html.component({ name: 'AsyncSelect', model, message, events }).make({
    init: ($) =>
      $.set({ open: false, query: '', status: 'loading', results: [], selected: initial }).run(
        load.make({ query: '', retry: false }),
      ),
    update: {
      SetOpen: ($, { open }) => $.evolve({ open }),
      Search: ($, { query, retry }) =>
        $.evolve({ query, status: 'loading', results: [] }).run(load.make({ query, retry })),
      Loaded: ($, { results }) => $.evolve({ results, status: 'ready' }),
      Failed: ($) => $.evolve({ status: 'failed' }),
      Pick: ($, { values }) => {
        const known = new Map([...$.model.selected, ...$.model.results].map((item) => [item.value, item]))
        return $.evolve({ selected: values.map((value) => known.get(value)!) }).emit(
          events.Picked({ values }),
        )
      },
    },
    view: (h, { open, query, status, results, selected }) =>
      Combobox(h, {
        props: {
          open,
          multiple: true,
          value: selected.map((item) => item.value),
          inputValue: query,
          items: selected,
          filteredItems: results,
          align: 'start',
          sideOffset: 6,
        },
        onEmit: {
          RequestedOpen: () => message.SetOpen({ open: true }),
          RequestedClose: () => message.SetOpen({ open: false }),
          RequestedInputValue: ({ inputValue }) => message.Search({ query: inputValue, retry: false }),
          Picked: ({ value }) =>
            message.Pick({ values: typeof value === 'string' ? [value] : (value ?? []) }),
          Highlighted: () => undefined,
          Settled: () => undefined,
        },
        view: (box) =>
          h.div.class('lobe-multi').children(
            box.inputGroup(h.div).children(
              box.chips(h.div.class('lobe-multi-field').attr('aria-label', label)).children(
                selected.map(({ value, label }) =>
                  box
                    .chip({ element: h.div.class('lobe-multi-chip'), value })
                    .children(
                      h.span.children(label),
                      box
                        .chipRemove({ element: h.button.attr('aria-label', `Remove ${label}`), value })
                        .children('×'),
                    ),
                ),
                box.input(h.input.attr('aria-label', label).attr('placeholder', label)),
              ),
            ),
            box.positioner(h.div.class('choice-positioner')).children(
              box.popup(h.div.class('choice-popup lobe-multi-popup')).children(
                box.empty(h.div.class('lobe-multi-status')).children(
                  status === 'loading' ? 'Loading…' : status === 'failed' ? 'Search failed.' : 'No results',
                  status === 'failed' &&
                    h.button
                      .attr('type', 'button')
                      .on('mousedown', () => undefined, { preventDefault: 'always' })
                      .on('click', message.Search({ query, retry: true }))
                      .children('Retry'),
                ),
                box.list(h.div.attr('aria-label', label)).children(
                  box.items.map(({ value, label }) =>
                    box.item({ element: h.div.class('choice-item'), value }).children(
                      label,
                      box
                        .itemIndicator({
                          element: h.span.class('choice-check').attr('aria-hidden', 'true'),
                          value,
                        })
                        ?.children('✓'),
                    ),
                  ),
                ),
              ),
            ),
          ),
      }),
  })
}
