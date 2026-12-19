import type { View } from 'effect/ui'
import type { Html } from 'effect/ui/html'
import { Collapsible as KitCollapsible } from 'effect/ui/kit'
import { classes } from '../../lib/styles/collapsible'

/** Lobe's panel is controlled externally and has no built-in trigger. */
export function Collapsible<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly key?: string
    readonly open: boolean
    readonly keepMounted?: boolean
    readonly className?: string
    readonly contentClassName?: string
    readonly style?: string
    readonly contentStyle?: string
    readonly children?: View.Input<Msg>
  },
) {
  const { key, open, keepMounted, className, contentClassName, style, contentStyle, children } = options
  return KitCollapsible(h, {
    key,
    props: { open, keepMounted },
    view: (part) =>
      part.root(h.div.class('lobe-collapsible')).children(
        part
          .panel(
            h.div.class(`lobe-collapsible__panel ${classes.panel} ${className ?? ''}`).attr('style', style),
          )
          ?.children(
            h.div
              .class(`lobe-collapsible__content ${classes.content} ${contentClassName ?? ''}`)
              .attr('style', contentStyle)
              .children(children),
          ),
      ),
  })
}
