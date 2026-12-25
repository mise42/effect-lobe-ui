import type { View } from 'effect/ui'
import type { Html } from 'effect/ui/html'
import { Button as KitButton, Progress as KitProgress } from 'effect/ui/kit'
import { classes } from '../../lib/styles/controls'
import { classes as dots } from '../../lib/styles/loading'
import { Icon, type IconNode } from '../actions/index'

type Child<Msg> = View.Content<Msg> | string | false | null | undefined
type Content<Msg> = Child<Msg> | ReadonlyArray<Child<Msg>>
type Length = number | string

// Lucide 1.x icon data for the glyphs Lobe 6.31 draws.
const loaderCircle: IconNode = [['path', { d: 'M21 12a9 9 0 1 1-6.219-8.56' }]]
const plus: IconNode = [
  ['path', { d: 'M5 12h14' }],
  ['path', { d: 'M12 5v14' }],
]
const check: IconNode = [['path', { d: 'M20 6 9 17l-5-5' }]]
const cross: IconNode = [
  ['path', { d: 'M18 6 6 18' }],
  ['path', { d: 'm6 6 12 12' }],
]

const px = (value: Length | undefined) => (typeof value === 'number' ? `${value}px` : value)

function srOnly<Msg>(h: Html.H<Msg>, text: string) {
  return h.span.class('lobe-loading-sr-only').children(text)
}

/** A ring drawn from a percentage, or a quarter arc that turns while the percentage is unknown. */
function ring<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly diameter: number
    readonly stroke: number
    readonly percentage: number | null
    /** Draw on Lobe Spin's 24-unit canvas (r 9, stroke 2.5), scaled to `diameter` pixels. */
    readonly spin?: boolean
  },
) {
  const { percentage } = options
  const diameter = options.spin ? 24 : options.diameter
  const stroke = options.spin ? 2.5 : options.stroke
  const radius = options.spin ? 9 : diameter / 2 - stroke
  const circumference = 2 * Math.PI * radius
  const share = percentage ?? 25
  const circle = (part: 'track' | 'bar') =>
    h.circle.class(`lobe-loading-ring-${part}`).attrs({
      cx: `${diameter / 2}`,
      cy: `${diameter / 2}`,
      r: `${radius}`,
      fill: 'none',
      'stroke-width': `${stroke}`,
      ...(part === 'bar' && {
        'stroke-linecap': 'round',
        'stroke-dasharray': `${circumference}`,
        'stroke-dashoffset': `${circumference * (1 - share / 100)}`,
      }),
    })
  return h.svg
    .class('lobe-loading-ring')
    .attrs({
      width: `${options.diameter}`,
      height: `${options.diameter}`,
      viewBox: `0 0 ${diameter} ${diameter}`,
      'aria-hidden': 'true',
      'data-indeterminate': percentage === null ? '' : undefined,
    })
    .children(circle('track'), circle('bar'))
}

export function LoadingDots<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly variant?: 'dots' | 'typing' | 'wave' | 'pulse' | 'orbit'
    readonly size?: number
    readonly gap?: number
    readonly color?: string
  } = {},
) {
  const { variant = 'dots', size = 8, gap, color } = options
  const children = dots.variants[variant].map((cls) => h.div.class(cls))
  return h.div
    .class(variant === 'orbit' ? dots.orbitWrapper : dots.container)
    .attr('data-variant', variant)
    .style({
      '--loading-dots-size': px(size),
      '--loading-dots-gap': px(gap),
      '--loading-dots-color': color,
    })
    .children(variant === 'orbit' ? h.div.class(dots.orbitContainer).children(children) : children)
}

const spinSizes = { small: 14, middle: 20, large: 32 } as const

// Lobe's NetworkGlyph: drawn in a 100-unit box and scaled down, with node and particle sizes
// kept above a visible floor.
const layers = [0, 1, 2]
const unit = 25
function networkGlyph<Msg>(h: Html.H<Msg>, px: number) {
  const floor = (units: number, min: number) => Math.max(units, (min * 100) / px)
  const line = (h as unknown as Record<'line', { attrs: (attrs: Record<string, string>) => Html.SvgElement<Msg> }>).line
  return h.span
    .class(dots.network.root)
    .style({ width: `${px}px`, height: `${px}px` })
    .children(
      h.span
        .class(dots.network.box)
        .style({
          '--spin-node-size': `${floor(6, 2)}px`,
          '--spin-particle-size': `${floor(3, 1.5)}px`,
          transform: `scale(${px / 100})`,
        })
        .children(
          h.svg.class(dots.network.lines).attr('viewBox', '0 0 100 100').children(
            ...layers.slice(0, -1).flatMap((layer) =>
              layers.flatMap((from) =>
                layers.map((to) =>
                  line.attrs({
                    class: dots.network.line,
                    x1: String(unit + layer * unit),
                    x2: String(unit + (layer + 1) * unit),
                    y1: String(unit + from * unit),
                    y2: String(unit + to * unit),
                  }),
                ),
              ),
            ),
          ),
          ...layers.flatMap((layer, column) =>
            layers.map((row) =>
              h.i.class(dots.network.node).style({
                animationDelay: `${(column * 3 + row) * 0.2}s`,
                left: `${unit + layer * unit}px`,
                top: `${unit + row * unit}px`,
              }),
            ),
          ),
          ...[0, 1, 2].map((index) =>
            h.i.class(dots.network.particle).style({ animationDelay: `${index * 0.6}s` }),
          ),
          h.b.class(dots.network.core),
          h.u.class(dots.network.ring),
        ),
    )
}

/**
 * Lobe Spin. Alone it is a polite status that reads `label`; around `content` it lays a translucent
 * overlay with the glyph and `tip` over it and marks the content busy. With `percent` the glyph is a
 * ring and the status becomes a progress bar. `spinning: false` removes the overlay and keeps the content.
 */
export function Spin<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly size?: keyof typeof spinSizes | number
    /** What a screen reader hears while it spins, 加载中 by default; over `content` a `tip` replaces it. */
    readonly label?: string
    readonly tip?: string
    /** Known progress from 0 to 100, drawn as a ring. */
    readonly percent?: number
    readonly spinning?: boolean
    readonly content?: Content<Msg>
    /** With `percent` the ring is a Kit progress bar: give sibling bars distinct keys. */
    readonly key?: string
    /** `network` draws Lobe's pulsing node grid instead of the turning arc; `percent` still wins. */
    readonly variant?: 'default' | 'network'
  },
) {
  const size = options.size ?? 'middle'
  const diameter = typeof size === 'number' ? size : spinSizes[size]
  const label = options.label ?? '加载中'
  const wrapped = options.content !== undefined && options.content !== null
  const spinning = options.spinning !== false
  if (!spinning && !wrapped) return null
  const known = typeof options.percent === 'number' && Number.isFinite(options.percent)
  const network = !known && options.variant === 'network'
  const glyph = h.span
    .class('lobe-loading-spin-glyph')
    .attr('aria-hidden', 'true')
    .attr('data-spinning', known || network ? undefined : '')
    .children(
      network
        ? networkGlyph(h, diameter)
        : known
          ? ring(h, {
              diameter,
              stroke: 2.5,
              spin: true,
              percentage: Math.min(100, Math.max(0, options.percent!)),
            })
          : Icon(h, { icon: loaderCircle, size: diameter }),
    )
  const tip = wrapped && options.tip ? h.span.class('lobe-loading-spin-tip').children(options.tip) : null
  const indicator = (root: ReturnType<typeof h.div.class>) =>
    known
      ? KitProgress(h, {
          key: options.key,
          props: {
            value: options.percent!,
            valueText: options.tip ? `${options.tip} ${Math.round(options.percent!)}%` : undefined,
          },
          view: (progress) =>
            progress
              .root(root)
              .children(progress.label(h.span.class('lobe-loading-sr-only')).children(label), glyph, tip),
        })
      : root.attr('role', 'status').children(glyph, tip ?? srOnly(h, label))
  const sizeAttr = typeof size === 'string' ? size : undefined
  if (!wrapped) return indicator(h.div.class('lobe-loading-spin').attr('data-size', sizeAttr))
  return h.div
    .class('lobe-loading-spin-wrapper')
    .attr('data-size', sizeAttr)
    .children(
      // The content keeps its element while the overlay comes and goes, so focus and input survive.
      h.div
        .class('lobe-loading-spin-content')
        .attr('aria-busy', spinning ? 'true' : undefined)
        .children(options.content),
      spinning && indicator(h.div.class('lobe-loading-spin-overlay')),
    )
}

/**
 * Lobe Skeleton: `block` (sized by `width`, `height` and `radius`), `text` (`lines` 12px lines, the
 * last 60% wide), `card` (an avatar and three lines) or `chart` (seven bars). Always hidden from
 * assistive technology; pass `label` to wrap it in a status that reads the label instead.
 */
export function Skeleton<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly type?: 'block' | 'text' | 'card' | 'chart'
    readonly lines?: number
    readonly width?: Length
    readonly height?: Length
    readonly radius?: Length
    readonly style?: Omit<Html.Style, 'flex'> & { readonly flex?: Html.Style['flex'] | number }
    readonly animated?: boolean | 'fade' | 'sweep'
    readonly label?: string
  } = {},
) {
  const type = options.type ?? 'block'
  const animated = options.animated === false ? undefined : options.animated === 'sweep' ? 'sweep' : 'fade'
  const piece = (part: string, style: Html.Style = {}) =>
    h.div
      .class('lobe-loading-skeleton', `lobe-loading-skeleton-${part}`)
      .attr('data-animated', animated)
      .style(style)
  const flex = options.style?.flex
  const size: Html.Style = {
    width: px(options.width),
    height: px(options.height),
    borderRadius: type === 'block' ? px(options.radius) : undefined,
    ...options.style,
    flex: typeof flex === 'number' ? String(flex) : flex,
  }
  const lines = Math.max(1, Math.floor(options.lines ?? 3))
  const skeleton =
    type === 'block'
      ? piece('block', size).attr('aria-hidden', 'true')
      : h.div
          .class(`lobe-loading-skeleton-${type}`)
          .attrs({ 'aria-hidden': 'true', 'data-type': type })
          .style(size)
          .children(
            type === 'chart'
              ? [40, 65, 50, 80, 58, 90, 72].map((bar) => piece('bar', { height: `${bar}%` }))
              : type === 'card'
                ? [
                    piece('avatar'),
                    h.div
                      .class('lobe-loading-skeleton-body')
                      .children(...['33.333%', '100%', '80%'].map((width) => piece('line', { width }))),
                  ]
                : Array.from({ length: lines }, (_, i) =>
                    piece('line', { width: i === lines - 1 ? '60%' : '100%' }),
                  ),
          )
  return options.label === undefined
    ? skeleton
    : h.div
        .class('lobe-loading-skeleton-status')
        .style({ display: 'contents' })
        .children(srOnly(h, options.label).attr('role', 'status'), skeleton)
}

const circleSizes = {
  small: [20, 2],
  middle: [40, 3],
  large: [72, 4],
} as const

/**
 * Lobe Progress as a `line` or a `circle`, on the Kit's progress bar. `percent: null` means the
 * amount is unknown: the bar slides (a striped bar with reduced motion) and reports no value.
 * Without `label`, name the bar with `ariaLabel`. `format` builds the shown and spoken value text.
 */
export function Progress<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly percent: number | null
    readonly label?: string
    readonly ariaLabel?: string
    readonly caption?: string
    readonly type?: 'line' | 'circle'
    /** Preset or pixels: line height or circle diameter. */
    readonly size?: 'small' | 'middle' | 'large' | number
    readonly status?: 'normal' | 'active' | 'success' | 'exception'
    readonly showInfo?: boolean
    readonly showStatusIcon?: boolean
    readonly format?: (percent: number) => string
    /** Each bar is a Kit progress bar: give sibling bars distinct keys. */
    readonly key?: string
  },
) {
  const type = options.type ?? 'line'
  const size = options.size ?? 'middle'
  const status = options.status ?? 'normal'
  const known = options.percent !== null && Number.isFinite(options.percent)
  const clamped = known ? Math.min(100, Math.max(0, options.percent!)) : null
  const icon =
    known && options.showStatusIcon !== false && (status === 'success' || status === 'exception')
      ? Icon(h, {
          icon: status === 'success' ? check : cross,
          size: 14,
          className: 'lobe-loading-progress-icon',
        })
      : null
  const showInfo = options.showInfo !== false
  return KitProgress(h, {
    key: options.key,
    props: {
      value: clamped,
      valueText: clamped !== null && options.format ? options.format(clamped) : undefined,
    },
    view: (progress) => {
      const root = progress.root(h.div.class('lobe-loading-progress')).attrs({
        'data-type': type,
        'data-size': typeof size === 'string' ? size : undefined,
        'data-status': status,
      })
      // Without a visible label the Kit's label part still names the bar, visually hidden.
      const label = options.label
        ? progress.label(h.span.class('lobe-loading-progress-label')).children(options.label)
        : null
      const hidden =
        !options.label &&
        progress.label(h.span.class('lobe-loading-sr-only')).children(options.ariaLabel ?? '进度')
      const info =
        showInfo &&
        progress.value(
          h.span.class('lobe-loading-progress-info').style({
            fontSize:
              type === 'circle' && typeof size === 'number' ? px(Math.round(size * 0.15 + 6)) : undefined,
          }),
        )
      const caption =
        options.caption && h.span.class('lobe-loading-progress-caption').children(options.caption)
      if (type === 'circle') {
        const [diameter, stroke] =
          typeof size === 'number' ? [size, Math.max(2, Math.round((size * 3) / 40))] : circleSizes[size]
        return root.children(
          hidden,
          h.div
            .class('lobe-loading-progress-ring')
            .children(
              ring(h, { diameter, stroke, percentage: progress.percentage }),
              info && diameter >= 40 && (icon ? info.children(icon) : info),
            ),
          (label || caption) && h.div.class('lobe-loading-progress-meta').children(label, caption),
        )
      }
      return root.children(
        hidden,
        (label || info) &&
          h.div
            .class('lobe-loading-progress-meta')
            .children(label ?? h.span, info && (icon ? info.children(icon) : info)),
        progress
          .track(
            h.div
              .class('lobe-loading-progress-track')
              .style({ height: typeof size === 'number' ? px(size) : undefined }),
          )
          .children(progress.indicator(h.div.class('lobe-loading-progress-bar'))),
        caption,
      )
    },
  })
}

/** Lobe's `action={{ label, onClick }}` form, rendered as a primary button. */
export interface EmptyAction<Msg> {
  readonly label: string
  readonly onPress?: Msg
  readonly disabled?: boolean
}

const isEmptyAction = <Msg>(action: Content<Msg> | EmptyAction<Msg>): action is EmptyAction<Msg> =>
  typeof action === 'object' && action !== null && 'label' in action && typeof action.label === 'string'

/**
 * Lobe Empty: an icon or image, a title, a description and an action. `type: 'page'` lays them out
 * as a page-level start state; `variant: 'dashed'` frames them, and with `onPress` the whole frame
 * is one button (with a plus icon unless `icon` is given). A pressable frame draws no `action`.
 */
export function Empty<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly title?: string
    readonly description?: string
    readonly icon?: IconNode
    readonly iconSize?: number
    readonly image?: Content<Msg>
    readonly type?: 'default' | 'page'
    readonly variant?: 'default' | 'dashed'
    readonly align?: 'center' | 'flex-start'
    readonly action?: Content<Msg> | EmptyAction<NoInfer<Msg>>
    readonly onPress?: NoInfer<Msg>
  },
) {
  const page = options.type === 'page'
  const variant = page ? 'default' : (options.variant ?? 'default')
  const pressable = variant === 'dashed' && options.onPress !== undefined
  const align = options.align ?? (page ? 'flex-start' : 'center')
  const icon = options.icon ?? (pressable ? plus : undefined)
  const iconSize = options.iconSize ?? (page ? 36 : variant === 'dashed' ? 20 : 32)
  // Inside a button only phrasing content is allowed, so every part is a span laid out as a block.
  const part = (name: string) => (pressable ? h.span : h.div).class(`lobe-loading-empty-${name}`)
  const cover =
    options.image !== undefined && options.image !== null
      ? part('cover').children(options.image)
      : icon &&
        part('cover').children(
          Icon(h, {
            icon,
            size: { size: iconSize, strokeWidth: page ? 1.25 : 2 },
          }),
        )
  const action = options.action
  const actionNode =
    !pressable &&
    action !== undefined &&
    action !== null &&
    action !== false &&
    part('action').children(
      isEmptyAction(action)
        ? KitButton(h, {
            props: { disabled: action.disabled },
            onPress: action.onPress,
          })
            .class(classes.buttonVariants.primary)
            .attrs({
              'data-variant': 'primary',
              'data-size': 'middle',
              'data-shape': 'default',
            })
            .children(action.label)
        : action,
    )
  const text = [
    options.title && part('title').children(options.title),
    options.description && part('description').children(options.description),
  ]
  const root = pressable ? KitButton(h, { onPress: options.onPress }) : h.div
  return root
    .class('lobe-loading-empty')
    .attrs({
      'data-type': page ? 'page' : 'default',
      'data-variant': variant,
      'data-align': align,
    })
    .style({
      alignItems: align,
      textAlign: !page && align === 'center' ? 'center' : undefined,
    })
    .children(cover, ...(page ? [h.div.children(...text, actionNode)] : [...text, actionNode]))
}
