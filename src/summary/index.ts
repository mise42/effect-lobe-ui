import type { View } from 'effect/ui'
import type { Html } from 'effect/ui/html'

/** A value Descriptions or Statistic shows; numbers are grouped like Lobe 6.31's Statistic. */
export type SummaryValue<Msg> = View.Input<Msg> | number

/** Container widths, in px, at which a responsive Descriptions switches its column count. */
export const descriptionsBreakpoints = { xs: 0, sm: 576, md: 768, lg: 992 } as const
type Breakpoint = keyof typeof descriptionsBreakpoints
const breakpoints = Object.keys(descriptionsBreakpoints) as ReadonlyArray<Breakpoint>

/** A column count, or counts by the component's own width; a missing size takes the next smaller one. */
export type DescriptionsColumn = number | { readonly [size in Breakpoint]?: number }

export interface DescriptionsItem<Msg> {
  readonly label?: View.Input<Msg>
  readonly value?: SummaryValue<Msg>
  /** Muted line under the value, such as a time zone. */
  readonly hint?: View.Input<Msg>
  /** Columns the value takes, clamped to the column count at each size. */
  readonly span?: number
}

// Lobe 6.31 formatStatisticValue: en-US grouping on the integer part, the decimals as written
// unless `precision` fixes them. Numeric strings are formatted too; other strings pass through.
export function formatStatisticValue(value: number | string | null | undefined, precision?: number): string {
  if (value === undefined || value === null) return ''
  if (typeof value === 'string') {
    if (!/^-?\d+(\.\d+)?$/.test(value)) return value
    return formatStatisticValue(Number(value), precision)
  }
  if (!Number.isFinite(value)) return String(value)
  if (precision !== undefined)
    return new Intl.NumberFormat('en-US', {
      maximumFractionDigits: precision,
      minimumFractionDigits: precision,
    }).format(value)
  const raw = String(value)
  if (raw.includes('e')) return raw
  const [integer, decimal] = raw.split('.')
  const grouped = grouping.format(Number(integer))
  return decimal ? `${grouped}.${decimal}` : grouped
}
const grouping = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })

// Lobe leaves a missing value blank. A summary reads better with a muted mark that says "no value".
const isEmpty = (value: unknown) =>
  value === undefined ||
  value === null ||
  value === false ||
  (typeof value === 'number' && Number.isNaN(value)) ||
  (typeof value === 'string' && value.trim() === '') ||
  (Array.isArray(value) && value.length === 0)

function Empty<Msg>(h: Html.H<Msg>, text: string) {
  return h.span.class('lobe-summary-empty').attr('data-empty', '').children(text)
}

function counts(column: DescriptionsColumn) {
  const sizes = typeof column === 'number' ? { xs: column } : column
  let last = 1
  return breakpoints.map((size) => (last = Math.max(1, Math.floor(sizes[size] ?? last))))
}

// Lobe's placement: an item that does not fit the rest of the row starts the next one.
function placements(spans: ReadonlyArray<number>, columns: number) {
  let cursor = 0
  return spans.map((wanted) => {
    const span = Math.min(Math.max(Math.floor(wanted), 1), columns)
    if (cursor + span > columns) cursor = 0
    const start = cursor
    cursor = (cursor + span) % columns
    return { start, span }
  })
}

/**
 * Lobe 6.31 Descriptions: label and value pairs in `column` columns, optionally bordered, with a
 * title and extra. `column` may vary with the component's own width; see `descriptionsBreakpoints`.
 * Empty values show `empty`.
 */
export function Descriptions<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly items: ReadonlyArray<DescriptionsItem<Msg>>
    readonly column?: DescriptionsColumn
    readonly bordered?: boolean
    readonly colon?: boolean
    readonly title?: View.Input<Msg>
    readonly extra?: View.Input<Msg>
    readonly empty?: string
  },
) {
  const { items, column = 1, bordered = false, colon = true, title, extra, empty = '—' } = options
  const columns = counts(column)
  const layouts = columns.map((n) =>
    placements(
      items.map((item) => item.span ?? 1),
      n,
    ),
  )
  const vars = (cell: (place: { start: number; span: number }) => string, index: number) =>
    Object.fromEntries(breakpoints.map((size, b) => [`--summary-at-${size}`, cell(layouts[b]![index]!)]))
  const header =
    (title != null || extra != null) &&
    h.div
      .class('lobe-summary-descriptions__header')
      .children(
        h.div.class('lobe-summary-descriptions__title').children(title),
        extra != null && h.div.class('lobe-summary-descriptions__extra').children(extra),
      )
  const list = h.dl
    .class('lobe-summary-descriptions__list')
    .style(
      Object.fromEntries(breakpoints.map((size, b) => [`--summary-columns-${size}`, String(columns[b])])),
    )
    .children(
      ...items.map((item, index) =>
        h.div.class('lobe-summary-descriptions__item').children(
          h.dt
            .class('lobe-summary-descriptions__label')
            .style(vars(({ start }) => String(start * 2 + 1), index))
            .children(item.label, colon && item.label != null ? ':' : null),
          h.dd
            .class('lobe-summary-descriptions__content')
            .style(
              vars(
                ({ start, span }) =>
                  span > 1 ? `${start * 2 + 2} / span ${span * 2 - 1}` : `${start * 2 + 2}`,
                index,
              ),
            )
            .children(
              isEmpty(item.value)
                ? Empty(h, empty)
                : typeof item.value === 'number'
                  ? formatStatisticValue(item.value)
                  : item.value,
              item.hint != null && h.div.class('lobe-summary-descriptions__hint').children(item.hint),
            ),
        ),
      ),
    )
  return h.div
    .class('lobe-summary-descriptions')
    .attrs({
      'data-bordered': bordered ? '' : undefined,
      'data-responsive': typeof column === 'number' ? undefined : '',
    })
    .children(header, list)
}

/**
 * Lobe 6.31 Statistic: a title over a large tabular number with optional prefix and suffix.
 * Numbers and numeric strings are grouped; `precision` fixes the decimals. An empty value or NaN
 * shows `empty`; `loading` shows a skeleton and marks the root busy.
 */
export function Statistic<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly value?: number | string | null
    readonly title?: View.Input<Msg>
    readonly prefix?: View.Input<Msg>
    readonly suffix?: View.Input<Msg>
    readonly precision?: number
    readonly formatter?: (value: number | string | null | undefined) => View.Input<Msg>
    readonly loading?: boolean
    readonly empty?: string
  },
) {
  const { value, title, prefix, suffix, precision, formatter, loading = false, empty = '—' } = options
  const blank = isEmpty(value)
  const number = blank
    ? Empty(h, empty)
    : formatter
      ? formatter(value)
      : formatStatisticValue(value, precision)
  return h.div
    .class('lobe-summary-statistic')
    .attrs({ 'data-loading': loading ? '' : undefined, 'aria-busy': loading ? 'true' : undefined })
    .children(
      title != null && h.div.class('lobe-summary-statistic__title').children(title),
      loading
        ? h.div.class('lobe-summary-statistic__skeleton').attr('aria-hidden', 'true')
        : h.div
            .class('lobe-summary-statistic__value')
            .children(
              !blank && prefix != null && h.span.class('lobe-summary-statistic__prefix').children(prefix),
              h.span.class('lobe-summary-statistic__number').children(number),
              !blank && suffix != null && h.span.class('lobe-summary-statistic__suffix').children(suffix),
            ),
    )
}

/**
 * Lobe 6.31 Divider: a horizontal or vertical separator line, solid or dashed. Text, when given,
 * sits in the middle of a horizontal line.
 */
export function Divider<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly orientation?: 'horizontal' | 'vertical'
    readonly dashed?: boolean
    readonly children?: View.Input<Msg>
  } = {},
) {
  const { orientation = 'horizontal', dashed = false, children } = options
  const text = orientation === 'horizontal' && children != null && children !== false
  return h.div
    .class('lobe-summary-divider')
    .attrs({
      role: 'separator',
      'aria-orientation': orientation,
      'data-orientation': orientation,
      'data-dashed': dashed ? '' : undefined,
      'data-text': text ? '' : undefined,
    })
    .children(text ? h.span.class('lobe-summary-divider__text').children(children) : null)
}
