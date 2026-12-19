// Lobe UI 6.31 DiffStat (MIT, see LICENSE.lobe-ui).
import type { Html } from 'effect/ui/html'

export type DiffStatKind = 'added' | 'deleted' | 'modified' | 'renamed'
export interface DiffStatProps {
  readonly additions?: number
  readonly deletions?: number
  readonly hideZero?: boolean
  readonly kind?: DiffStatKind
  readonly className?: string
  readonly classNames?: Partial<Record<'kind' | 'additions' | 'deletions', string>>
  readonly style?: Html.Style
}

export function DiffStat<Msg>(h: Html.H<Msg>, props: DiffStatProps = {}) {
  const { additions = 0, deletions = 0, hideZero, kind, className, classNames, style } = props
  const counts = additions !== 0 || deletions !== 0
  if (!counts && !kind) return null
  return h.span
    .class('lobe-diff-stat', 'el-diff-stat', className)
    .attr('data-kind', kind)
    .style(style ?? {})
    .children(
      kind && h.span.class('lobe-diff-stat__kind', classNames?.kind).attr('aria-hidden', 'true'),
      counts &&
        (!hideZero || additions > 0) &&
        h.span.class('lobe-diff-stat__additions', classNames?.additions).children(`+${additions}`),
      counts &&
        (!hideZero || deletions > 0) &&
        h.span.class('lobe-diff-stat__deletions', classNames?.deletions).children(`−${deletions}`),
    )
}
