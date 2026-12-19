import type { View } from 'effect/ui'
import type { Html } from 'effect/ui/html'
import { Icon, type IconNode } from '../actions/index'
import { Block, Flexbox } from '../layout/index'

export type ResultStatus = 'success' | 'error' | 'info' | 'warning'

// Lucide Check, X, Info and TriangleAlert as used by Lobe 6.31 Result.
const icons: Record<ResultStatus, IconNode> = {
  success: [['path', { d: 'M20 6 9 17l-5-5' }]],
  error: [
    ['path', { d: 'M18 6 6 18' }],
    ['path', { d: 'm6 6 12 12' }],
  ],
  info: [
    ['circle', { cx: 12, cy: 12, r: 10 }],
    ['path', { d: 'M12 16v-4' }],
    ['path', { d: 'M12 8h.01' }],
  ],
  warning: [
    ['path', { d: 'm21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3' }],
    ['path', { d: 'M12 9v4' }],
    ['path', { d: 'M12 17h.01' }],
  ],
}

export function Result<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly status?: ResultStatus
    readonly title?: View.Input<Msg, never>
    readonly subTitle?: View.Input<Msg, never>
    readonly icon?: View.Input<Msg, never>
    readonly extra?: View.Input<Msg, never>
    readonly children?: View.Input<Msg, never>
    readonly className?: string
    readonly style?: Html.Style
  } = {},
) {
  const { status = 'info', title, subTitle, icon, extra, children, className, style } = options
  const mark = h.div.class('lobe-result__icon')
  return Flexbox(h.section.class('lobe-result effect-result', className).attr('data-status', status), {
    align: 'center',
    gap: 6,
    paddingBlock: 16,
    paddingInline: 8,
    style,
  }).children(
    icon
      ? mark.children(icon)
      : Block(mark, { align: 'center', justify: 'center', width: 72, height: 72 }).children(
          Icon(h, {
            icon: icons[status],
            size: { size: 36, strokeWidth: status === 'error' || status === 'success' ? 2.5 : 2 },
          }),
        ),
    title && h.h3.class('lobe-result__title').children(title),
    subTitle && h.p.class('lobe-result__sub-title').children(subTitle),
    extra &&
      Flexbox(h.div.class('lobe-result-extra lobe-result__extra'), {
        horizontal: true,
        gap: 8,
        align: 'center',
        justify: 'center',
        wrap: 'wrap',
      }).children(extra),
    children,
  )
}
