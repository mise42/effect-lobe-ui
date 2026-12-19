import { Effect, Stream } from 'effect'
import { Mount, type View } from 'effect/ui'
import type { Html } from 'effect/ui/html'
import { classes as s } from '../../lib/styles/comparison-table'

export type ComparisonTableValue<Msg> = View.Input<Msg> | boolean | number
export interface ComparisonTableRow<Msg> {
  readonly feature: View.Input<Msg>
  readonly values: ReadonlyArray<ComparisonTableValue<Msg>>
}

type Part = 'root' | 'header' | 'title' | 'table'
export type ComparisonTableClassNames = Partial<Record<Part, string>>
export type ComparisonTableStyles = Partial<Record<Part, Html.Style>>
export interface ComparisonTableProps<Msg> {
  readonly options: ReadonlyArray<View.Input<Msg>>
  readonly rows: ReadonlyArray<ComparisonTableRow<Msg>>
  readonly title?: View.Input<Msg>
  readonly featureLabel?: View.Input<Msg>
  readonly highlight?: number
  readonly recommendedLabel?: View.Input<Msg>
  readonly badgeRender?: (label: View.Input<Msg>) => View.Input<Msg>
  readonly className?: string
  readonly classNames?: ComparisonTableClassNames
  readonly style?: Html.Style
  readonly styles?: ComparisonTableStyles
}

const ScrollFade = Mount.makeStream('ComparisonTableScroll', {}, (node: HTMLElement) =>
  Stream.callback<never>(() =>
    Effect.acquireRelease(
      Effect.sync(() => {
        let fade = ''
        const update = () => {
          const max = node.scrollWidth - node.clientWidth
          const left = node.scrollLeft > 2
          const right = max > 2 && node.scrollLeft < max - 2
          const next = left && right ? s.fadeBoth : left ? s.fadeLeft : right ? s.fadeRight : ''
          if (next === fade) return
          if (fade) node.classList.remove(...fade.split(' '))
          if (next) node.classList.add(...next.split(' '))
          fade = next
        }
        const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update)
        observer?.observe(node)
        if (node.firstElementChild) observer?.observe(node.firstElementChild)
        node.addEventListener('scroll', update, { passive: true })
        update()
        return () => {
          node.removeEventListener('scroll', update)
          observer?.disconnect()
        }
      }),
      (stop) => Effect.sync(stop),
    ),
  ),
)

const format = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })
function renderValue<Msg>(h: Html.H<Msg>, value: ComparisonTableValue<Msg>) {
  if (typeof value === 'boolean') {
    const size = value ? '12' : '14'
    const icon = h.svg.attrs({
      'aria-label': value ? 'Yes' : 'No',
      role: 'img',
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': value ? '3' : '2',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    })
    return value
      ? h.span.class(s.check).children(icon.children(h.path.attr('d', 'M20 6 9 17l-5-5')))
      : icon.class(s.cross).children(h.path.attr('d', 'M18 6 6 18M6 6l12 12'))
  }
  if (value == null || value === '') return h.span.class(s.empty).children('-')
  return h.span.class(s.value).children(typeof value === 'number' ? format.format(value) : value)
}

export function ComparisonTable<Msg>(h: Html.H<Msg>, props: ComparisonTableProps<Msg>) {
  const { title, highlight, options, rows, classNames, styles, badgeRender } = props
  const hasTitle = title != null && title !== false
  const label = props.recommendedLabel ?? 'Recommended'
  const badge = () =>
    badgeRender
      ? badgeRender(label)
      : h.span
          .class('lobe-tag', s.badge.className)
          .attrs({
            'data-size': 'small',
            'data-color': 'purple',
            'data-variant': 'filled',
            'data-shape': 'normal',
          })
          .style(s.badge.style)
          .children(h.span.class('lobe-tag__text', s.badgeText).children(label))
  const head = h.thead.children(
    h.tr.class(s.headRow).children(
      h.th
        .class(s.featureHead)
        .attr('scope', 'col')
        .children(props.featureLabel ?? 'Feature'),
      options.map((option, i) =>
        h.th
          .class('lobe-comparison-table__option', i === highlight ? s.highlightedOption : s.option)
          .attrs({ scope: 'col', 'data-highlighted': i === highlight ? 'true' : undefined })
          .children(
            h.div
              .class(s.optionInner)
              .children(i === highlight && badge(), h.span.class(s.optionName).children(option)),
          ),
      ),
    ),
  )
  const body = h.tbody.children(
    rows.map((row) =>
      h.tr.class(s.row).children(
        h.td.class('lobe-comparison-table__feature', s.feature).children(row.feature),
        options.map((_, i) =>
          h.td
            .class('lobe-comparison-table__cell', i === highlight ? s.highlightedCell : s.cell)
            .attr('data-highlighted', i === highlight ? 'true' : undefined)
            .children(renderValue(h, row.values[i])),
        ),
      ),
    ),
  )
  return h.div
    .class('lobe-comparison-table', s.root, props.className, classNames?.root)
    .style({ ...styles?.root, ...props.style })
    .children(
      hasTitle &&
        h.div
          .class('lobe-comparison-table__header', s.header, classNames?.header)
          .style(styles?.header ?? {})
          .children(
            h.h3
              .class('lobe-comparison-table__title', s.title, classNames?.title)
              .style(styles?.title ?? {})
              .children(title),
          ),
      h.div
        .class(s.scroll)
        .onMount(ScrollFade())
        .children(
          h.table
            .class('lobe-comparison-table__table', hasTitle ? s.ruled : s.table, classNames?.table)
            .style(styles?.table ?? {})
            .children(head, body),
        ),
    )
}
