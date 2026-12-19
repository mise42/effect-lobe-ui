import { Effect, Schema, Stream } from 'effect'
import { Mount, type View } from 'effect/ui'
import type { Html } from 'effect/ui/html'

// Any HTML builder, such as `h.div` or `h.section`. It stands in for Lobe's `as` prop,
// and the functions below return it so callers keep chaining children, attributes and events.
// Typed by the methods used, since `h.div` itself is a callable shorthand rather than a builder instance.
interface Builder {
  class(...tokens: ReadonlyArray<Html.ClassToken>): any
  attrs(attrs: Record<string, string | undefined>): any
  style(style: Html.Style): any
  onMount(mount: any): any
}
type Size = number | string

const css = (value: Size | undefined) => (typeof value === 'number' ? `${value}px` : value)

export interface FlexboxOptions {
  readonly align?: 'center' | 'end' | 'flex-end' | 'flex-start' | 'start' | 'stretch' | 'baseline'
  readonly allowShrink?: boolean
  readonly direction?: 'vertical' | 'vertical-reverse' | 'horizontal' | 'horizontal-reverse'
  readonly distribution?: string
  readonly flex?: Size
  readonly gap?: Size
  readonly height?: Size
  readonly horizontal?: boolean
  readonly justify?: string
  readonly padding?: Size
  readonly paddingBlock?: Size
  readonly paddingInline?: Size
  readonly visible?: boolean
  readonly width?: Size
  readonly wrap?: 'nowrap' | 'wrap' | 'wrap-reverse'
  /** Merged after the layout variables, like React's `style`. A later `.style()` call replaces them. */
  readonly style?: Html.Style
}

const directions = {
  horizontal: 'row',
  'horizontal-reverse': 'row-reverse',
  vertical: 'column',
  'vertical-reverse': 'column-reverse',
} as const

/** Lobe `Flexbox`: the `.lobe-flex` rules from Lobe's theme.css, driven by the same CSS variables. */
export function Flexbox<B extends Builder>(element: B, options: FlexboxOptions = {}): B {
  const { direction, horizontal, wrap, align, height, padding, paddingBlock, paddingInline, gap } = options
  const justify = options.justify || options.distribution
  const row = horizontal || direction === 'horizontal'
  const width =
    row && !options.width && /^space-(between|around|evenly)$/.test(justify ?? '')
      ? '100%'
      : css(options.width)
  return element
    .class(
      'lobe-flex',
      paddingBlock !== undefined && 'lobe-flex-padding-block',
      paddingInline !== undefined && 'lobe-flex-padding-inline',
      options.visible === false && 'lobe-flex-hidden',
    )
    .style({
      '--lobe-flex': options.flex === undefined ? undefined : String(options.flex),
      '--lobe-flex-direction': horizontal ? 'row' : direction && directions[direction],
      '--lobe-flex-wrap': wrap,
      '--lobe-flex-justify': justify,
      '--lobe-flex-align': align,
      '--lobe-flex-width': width,
      '--lobe-flex-height': css(height),
      '--lobe-flex-padding': css(padding),
      '--lobe-flex-padding-inline': css(paddingInline),
      '--lobe-flex-padding-block': css(paddingBlock),
      '--lobe-flex-gap': css(gap),
      minWidth: options.allowShrink && '0',
      ...options.style,
    })
}

export function Center<B extends Builder>(
  element: B,
  options: Omit<FlexboxOptions, 'align' | 'justify'> = {},
): B {
  return Flexbox(element.class('lobe-center'), { ...options, align: 'center', justify: 'center' })
}

export interface TextOptions {
  readonly type?: 'secondary' | 'success' | 'warning' | 'danger' | 'info'
  readonly align?: 'left' | 'center' | 'right'
  readonly code?: boolean
  readonly color?: string
  readonly delete?: boolean
  readonly disabled?: boolean
  /** A `tooltip` shows as the native `title`; `tooltipWhenOverflow` sets it only while the text is cut off. */
  readonly ellipsis?:
    | boolean
    | {
        readonly rows?: number
        readonly tooltip?: boolean | string
        readonly tooltipWhenOverflow?: boolean
      }
  readonly fontSize?: Size
  readonly italic?: boolean
  readonly lineClamp?: number
  readonly lineHeight?: string
  readonly mark?: boolean
  readonly noWrap?: boolean
  readonly shiny?: boolean
  readonly shinyDuration?: string
  readonly strong?: boolean
  readonly textDecoration?: string
  readonly textTransform?: string
  readonly underline?: boolean
  readonly weight?: 'bold' | 'bolder' | number
  readonly whiteSpace?: string
  readonly wordBreak?: string
  readonly style?: Html.Style
}

// Keeps the element's `title` equal to its text, or only while the text overflows.
const TextTitle = Mount.makeStream(
  'TextTitle',
  { args: { always: Schema.Boolean } },
  (node: HTMLElement, { always }) =>
    Stream.callback<never>(() =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const sync = () => {
            const cut = node.scrollWidth > node.clientWidth || node.scrollHeight > node.clientHeight
            if (always || cut) node.title = node.textContent ?? ''
            else node.removeAttribute('title')
          }
          const resize = new ResizeObserver(sync)
          const mutation = new MutationObserver(sync)
          resize.observe(node)
          mutation.observe(node, {
            subtree: true,
            childList: true,
            characterData: true,
          })
          sync()
          return () => {
            resize.disconnect()
            mutation.disconnect()
          }
        }),
        (stop) => Effect.sync(stop),
      ),
    ),
)

/**
 * Lobe `Text`. Heading sizes follow the element's tag (`h1` to `h5`, and `p` drops its margins).
 * `ellipsis: { tooltipWhenOverflow: true }` uses the element's one mount.
 */
export function Text<B extends Builder>(element: B, options: TextOptions = {}): B {
  const { ellipsis, type, lineClamp } = options
  const rows = typeof ellipsis === 'object' ? ellipsis.rows : undefined
  const multi = !!rows && rows > 1
  const tooltip = typeof ellipsis === 'object' ? ellipsis.tooltip : undefined
  const tag = (element as unknown as { readonly tag: string }).tag
  let text = element
    .class(
      'lobe-text effect-text',
      options.shiny && 'lobe-text-shiny',
      !!ellipsis && (rows ? 'effect-text-ellipsis-multi' : 'effect-text-ellipsis'),
    )
    .attrs({
      'data-type': type,
      'data-as': /^(h[1-5]|p)$/.test(tag) ? tag : undefined,
      'data-code': options.code ? '' : undefined,
      'data-delete': options.delete ? '' : undefined,
      'data-disabled': options.disabled ? '' : undefined,
      'data-italic': options.italic ? '' : undefined,
      'data-mark': options.mark ? '' : undefined,
      'data-strong': options.strong ? '' : undefined,
      'data-underline': options.underline ? '' : undefined,
      title: typeof tooltip === 'string' ? tooltip : undefined,
    })
    .style({
      color: options.color,
      fontWeight: options.weight === undefined ? undefined : String(options.weight),
      lineHeight: options.lineHeight,
      textTransform: options.textTransform,
      textDecoration: options.textDecoration,
      wordBreak: options.wordBreak,
      WebkitLineClamp: rows === undefined ? undefined : String(rows),
      ...(!ellipsis &&
        !!lineClamp && {
          WebkitBoxOrient: 'vertical',
          WebkitLineClamp: String(lineClamp),
          display: '-webkit-box',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }),
      '--shiny-duration': options.shiny ? options.shinyDuration : undefined,
      fontSize: css(options.fontSize),
      textAlign: options.align,
      whiteSpace: options.whiteSpace ?? (!multi && options.noWrap ? 'nowrap' : undefined),
      ...options.style,
    })
  if (typeof ellipsis === 'object' && (ellipsis.tooltipWhenOverflow || tooltip === true))
    text = text.onMount(TextTitle({ always: tooltip === true })) as unknown as B
  return text
}

export interface BlockOptions extends FlexboxOptions {
  readonly variant?: 'filled' | 'outlined' | 'borderless'
  readonly clickable?: boolean
  readonly shadow?: boolean
  readonly glass?: boolean
}

/** Lobe `Block`: a Flexbox surface. Attach the click handler with `.on('click', …)`. */
export function Block<B extends Builder>(element: B, options: BlockOptions = {}): B {
  const { variant = 'filled', clickable, shadow, glass, ...flex } = options
  return Flexbox(
    element.class('lobe-block effect-block').attrs({
      'data-variant': variant,
      'data-clickable': clickable ? '' : undefined,
      'data-shadow': shadow ? '' : undefined,
      'data-glass': glass ? '' : undefined,
    }),
    flex,
  )
}

/** Lobe dashboard `PageHeader`: a bold `h1` title, an optional description, and actions at the end. */
export function PageHeader<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly title: View.Input<Msg, never>
    readonly description?: View.Input<Msg, never>
    /** A mark beside the title, such as an avatar. */
    readonly mark?: View.Input<Msg, never>
    readonly action?: View.Input<Msg, never>
  },
) {
  const { title, description, mark, action } = options
  return h.div.class('lobe-dashboard-page-header effect-page-header').children(
    Flexbox(h.div.class('lobe-dashboard-page-header__main'), {
      align: mark ? 'flex-start' : undefined,
      gap: 12,
      horizontal: Boolean(mark),
    }).children(
      mark,
      Flexbox(h.div.class('lobe-dashboard-page-header__copy'), {
        gap: 8,
      }).children(
        Text(h.h1.class('lobe-dashboard-page-header__title'), {
          weight: 'bold',
        }).children(title),
        description
          ? Text(h.div.class('lobe-dashboard-page-header__description')).children(description)
          : null,
      ),
    ),
    action
      ? h.div
          .class('lobe-dashboard-page-header__actions lobe-page-header-actions effect-page-header-actions')
          .children(action)
      : null,
  )
}
