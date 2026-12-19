import { Html } from 'effect/ui/html'
import { Popover as KitPopover } from 'effect/ui/kit'
import type { View } from 'effect/ui'

/** Lucide's icon data, such as `__iconData.node` or the `lucide` package's exports. */
export type IconNode = ReadonlyArray<readonly [tag: string, attrs: Readonly<Record<string, string | number>>]>

/** Lobe's preset sizes: small 14, middle 20, large 24; a number in pixels; or 1em when left out. */
export type IconSize =
  'small' | 'middle' | 'large' | number | { readonly size?: number; readonly strokeWidth?: number }

const presetSizes = { small: 14, middle: 20, large: 24 } as const

type SvgChild = { attrs: (attrs: Record<string, string>) => unknown }

export function Icon<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly icon: IconNode
    readonly size?: IconSize
    readonly color?: string
    readonly spin?: boolean
    readonly className?: string
    /** Accessible name; without it the icon is hidden from assistive technology. */
    readonly label?: string
  },
) {
  const { size: preset = undefined, strokeWidth = 2 } =
    typeof options.size === 'object'
      ? { size: options.size.size ?? 24, strokeWidth: options.size.strokeWidth }
      : {}
  const size =
    typeof options.size === 'number'
      ? options.size
      : typeof options.size === 'string'
        ? presetSizes[options.size]
        : preset
  const px = size === undefined ? '1em' : String(size)
  const tags = h as unknown as Record<string, SvgChild>
  return h.span
    .class(Html.classNames('el-icon anticon', options.className))
    .attrs({
      role: options.label ? 'img' : undefined,
      'aria-label': options.label,
      'aria-hidden': options.label ? undefined : 'true',
      'data-spin': options.spin ? 'true' : undefined,
    })
    .children(
      h.svg
        .attrs({
          xmlns: 'http://www.w3.org/2000/svg',
          width: px,
          height: px,
          viewBox: '0 0 24 24',
          fill: 'transparent',
          stroke: options.color ?? 'currentColor',
          'stroke-width': String(strokeWidth),
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
          class: 'lucide',
          'aria-hidden': 'true',
        })
        .children(
          ...(options.icon.map(([tag, { key: _key, ...attrs }]) =>
            tags[tag].attrs(Object.fromEntries(Object.entries(attrs).map(([k, v]) => [k, String(v)]))),
          ) as Array<Html.SvgElement<Msg>>),
        ),
    )
}

/**
 * Lobe `ActionIcon` (borderless): a square icon button in the tertiary text colour, 24, 36 or
 * 44px for small, middle or large. `label` names it for assistive technology; `title` adds a
 * native tooltip, where Lobe shows its Tooltip. Pass the result as a Kit Menu or Popover
 * trigger's `element` to open a menu from it.
 */
export function ActionIcon<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly icon: IconNode
    readonly label: string
    readonly title?: string
    readonly size?: 'small' | 'middle' | 'large'
    readonly disabled?: boolean
    readonly onClick?: Msg
  },
) {
  const { size = 'middle', onClick } = options
  const button = h.button
    .class('el-action-icon')
    .attrs({
      type: 'button',
      'aria-label': options.label,
      title: options.title,
      'data-size': size,
      'data-variant': 'borderless',
    })
    .disabled(options.disabled ?? false)
  return (onClick === undefined ? button : button.on('click', onClick)).children(
    Icon(h, { icon: options.icon, size, className: 'el-action-icon-icon' }),
  )
}

/** Lobe's placements: side, then the edge the popup lines up with. */
export type PopoverPlacement =
  | 'top'
  | 'topLeft'
  | 'topRight'
  | 'bottom'
  | 'bottomLeft'
  | 'bottomRight'
  | 'left'
  | 'leftTop'
  | 'leftBottom'
  | 'right'
  | 'rightTop'
  | 'rightBottom'

export const placements = {
  top: ['top', 'center'],
  topLeft: ['top', 'start'],
  topRight: ['top', 'end'],
  bottom: ['bottom', 'center'],
  bottomLeft: ['bottom', 'start'],
  bottomRight: ['bottom', 'end'],
  left: ['left', 'center'],
  leftTop: ['left', 'start'],
  leftBottom: ['left', 'end'],
  right: ['right', 'center'],
  rightTop: ['right', 'start'],
  rightBottom: ['right', 'end'],
} as const

type TriggerElement<Msg> = Html.Element<Msg, never, Html.EventsOf<'button'>, HTMLButtonElement, 'button'>

/**
 * A controlled popover (Lobe `Popover` with `open` and `onOpenChange`). The
 * parent owns `open` and maps `onOpenChange` to its own message. Pass the
 * trigger as a button builder, or `anchor` with the `id` of an element to
 * place against when the trigger isn't a button, such as a combobox input.
 * In anchor-only mode the caller opens it and sets aria-expanded and
 * aria-controls on the input. Set initialFocus to false to keep typing.
 */
export function Popover<Msg, const C extends View.Children<Msg> = []>(
  h: Html.H<Msg>,
  options: {
    readonly open: boolean
    readonly onOpenChange: (open: boolean) => NoInfer<Msg>
    readonly content: C
    readonly trigger?: TriggerElement<Msg>
    readonly anchor?: string
    /** Popup id for an external trigger's aria-controls. */
    readonly id?: string
    /** Defaults to `'hover'`. */
    readonly triggerAction?: 'click' | 'hover'
    readonly placement?: PopoverPlacement
    readonly arrow?: boolean
    readonly disabled?: boolean
    readonly initialFocus?: boolean
    readonly finalFocus?: boolean
    readonly className?: string
    readonly contentStyle?: Html.Style
    /** Tells apart several popovers drawn in one view. */
    readonly key?: string
  },
) {
  const [side, align] = placements[options.placement ?? 'top']
  const hover = (options.triggerAction ?? 'hover') === 'hover'
  return KitPopover(h, {
    key: options.key,
    props: {
      open: options.open && !options.disabled,
      side,
      align,
      sideOffset: options.arrow ? 10 : 6,
      anchor: options.anchor,
      id: options.id,
      // Positioning alone leaves presses and focus on the anchor outside the dialog.
      triggerId: options.trigger ? undefined : options.anchor,
      initialFocus: options.initialFocus,
      finalFocus: options.finalFocus,
    },
    onEmit: {
      // Like Lobe, a hover-only trigger opens on hover alone, not on a press.
      RequestedOpen: ({ reason }) =>
        options.disabled || (hover && reason === 'trigger-press') ? undefined : options.onOpenChange(true),
      RequestedClose: () => options.onOpenChange(false),
      Settled: () => undefined,
    },
    view: (popover) =>
      h.span.class('el-popover-root').children(
        options.trigger &&
          popover.trigger({
            element: options.trigger.class('el-popover-trigger'),
            openOnHover: hover && !options.disabled,
            delay: 100,
            closeDelay: 100,
            disabled: options.disabled,
          }),
        popover.portal(h.div)?.children(
          popover
            .positioner(
              h.div.class('el-popover-positioner').attr('data-placement', options.placement ?? 'top'),
            )
            .children(
              popover.popup(h.div.class(Html.classNames('el-popover', options.className))).children(
                options.arrow && popover.arrow(h.div.class('el-popover-arrow')),
                popover
                  .viewport(h.div.class('el-popover-content'))
                  .style(options.contentStyle ?? {})
                  .children(...options.content),
              ),
            ),
        ),
      ),
  })
}
