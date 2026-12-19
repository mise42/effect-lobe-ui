import type { View } from 'effect/ui'
import type { Html } from 'effect/ui/html'
import { classes } from '../../lib/styles/surface'
import { Icon } from '../actions/index'
import { Block } from '../layout/index'
import { Skeleton, Spin } from '../loading/index'

const defined = <Msg>(node: View.Input<Msg>) => node != null && node !== false

/** Dashboard card. Loading replaces an absent body, but keeps existing content during refresh. */
export function Surface<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly title?: View.Input<Msg>
    readonly description?: View.Input<Msg>
    readonly extra?: View.Input<Msg>
    readonly children?: View.Input<Msg>
    readonly chart?: View.Input<Msg>
    readonly bleed?: boolean
    readonly padded?: boolean
    readonly loading?: boolean
    readonly href?: string
    /** Decorate the heading and arrow anchors with router events before adding their children. */
    readonly renderLink?: (anchor: ReturnType<typeof h.a.class>, href: string) => ReturnType<typeof h.a.class>
    readonly className?: string
    readonly style?: Html.Style
  } = {},
) {
  const { title, description, extra, href, children, loading, bleed, chart } = options
  const refreshing = loading && defined(children)
  const placeholder = loading && !defined(children)
  const trailing = refreshing || defined(extra)
  const header = defined(title) || defined(description) || trailing
  const pad = !bleed && (options.padded ?? (header || placeholder))
  const heading = h.div
    .class(classes.heading)
    .children(
      defined(title) && h.div.class(classes.title).children(title),
      defined(description) && h.div.class(classes.desc).children(description),
    )
  const link = (url: string, secondary = false) => {
    const anchor = h.a.class(secondary ? classes.arrowLink : classes.headingLink).attrs({
      href: url,
      'aria-hidden': secondary ? 'true' : undefined,
      tabindex: secondary ? '-1' : undefined,
    })
    return options.renderLink ? options.renderLink(anchor, url) : anchor
  }
  // Lucide ArrowUpRight, as used by dashboard/Surface.
  const arrow = href
    ? Icon(h, {
        icon: [
          ['path', { d: 'M7 7h10v10' }],
          ['path', { d: 'M7 17 17 7' }],
        ],
        className: trailing ? classes.arrowInLink : classes.arrow,
        size: 16,
      })
    : null
  const body = placeholder
    ? h.div
        .class(classes.loading)
        .attr('aria-busy', 'true')
        .children(Skeleton(h, { height: 220, radius: 8 }))
    : children
  return Block(h.div, { style: options.style })
    .class(
      'lobe-dashboard-surface lobe-surface',
      classes.root,
      !!href && classes.linked,
      bleed && 'lobe-surface-bleed',
      options.className,
    )
    .attrs({ 'data-bleed': bleed ? '' : undefined, 'data-linked': href ? '' : undefined })
    .children(
      header &&
        h.div
          .class(classes.header)
          .children(
            href ? link(href).children(heading, !trailing && arrow) : heading,
            trailing &&
              h.div
                .class(classes.extra)
                .children(
                  refreshing && Spin(h, { size: 'small' }),
                  extra,
                  href ? link(href, true).children(arrow) : null,
                ),
          ),
      pad ? h.div.class(classes.body, 'lobe-surface-table-bleed').children(body) : body,
      defined(chart) && h.div.class(classes.chart).children(chart),
    )
}
