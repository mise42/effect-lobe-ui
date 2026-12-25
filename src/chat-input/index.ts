// Lobe UI 6.31 chat (MIT, see LICENSE.lobe-ui): the input area, header and back-to-bottom button.
import { Effect, Schema, Stream } from 'effect'
import { Mount, type View } from 'effect/ui'
import type { Html } from 'effect/ui/html'
import { classes as c } from '../../lib/styles/chat-input'
import { classes as controls } from '../../lib/styles/controls'
import { ActionIcon, Icon, type IconNode } from '../actions/index'
import { Button } from '../controls/index'
import { DraggablePanel } from '../draggable-panel/index'
import { Flexbox } from '../layout/index'

// Lucide 1.94 (ISC) icon data.
const loader: IconNode = [['path', { d: 'M21 12a9 9 0 1 1-6.219-8.56' }]]
const enterIcon: IconNode = [
  ['path', { d: 'M20 4v7a4 4 0 0 1-4 4H4' }],
  ['path', { d: 'm9 10-5 5 5 5' }],
]
const shiftIcon: IconNode = [
  [
    'path',
    {
      d: 'M9 19a1 1 0 0 0 1 1h4a1 1 0 0 0 1-1v-6a1 1 0 0 1 1-1h3.293a.707.707 0 0 0 .5-1.207l-7.086-7.086a1 1 0 0 0-1.414 0l-7.086 7.086a.707.707 0 0 0 .5 1.207H8a1 1 0 0 1 1 1z',
    },
  ],
]
const backIcon: IconNode = [['path', { d: 'm15 18-6-6 6-6' }]]
const listEndIcon: IconNode = [
  ['path', { d: 'M16 5H3' }],
  ['path', { d: 'M16 12H3' }],
  ['path', { d: 'M9 19H3' }],
  ['path', { d: 'm16 16-3 3 3 3' }],
  ['path', { d: 'M21 5v12a2 2 0 0 1-2 2h-6' }],
]

const px = (v: number | string | undefined) => (typeof v === 'number' ? `${v}px` : v)

// ---------------------------------------------------------------------------
// ChatInputAreaInner
// ---------------------------------------------------------------------------

export interface ChatInputAreaInnerProps<Msg> {
  readonly value: string
  readonly onInput?: (value: string) => NoInfer<Msg>
  /** Enter sends, Shift+Enter starts a line; `mobile` swaps them. Never while composing or loading. */
  readonly onSend?: NoInfer<Msg>
  readonly loading?: boolean
  readonly mobile?: boolean
  readonly placeholder?: string
  /** Accessible name, the placeholder by default. */
  readonly label?: string
  readonly disabled?: boolean
  readonly autoFocus?: boolean
  readonly maxLength?: number
  readonly className?: string
  readonly style?: Html.Style
}

/** Lobe `ChatInputAreaInner`: a borderless textarea that sends on Enter and leaves IME commits alone. */
export function ChatInputAreaInner<Msg>(h: Html.H<Msg>, o: ChatInputAreaInnerProps<Msg>) {
  const { onInput, onSend, loading, mobile } = o
  let area = h.textarea
    .class('lobe-chat-chat-input-area__textarea lobe-chat-input-area-textarea', o.className)
    .attrs({
      placeholder: o.placeholder,
      'aria-label': o.label ?? o.placeholder ?? 'Message',
      maxlength: o.maxLength === undefined ? undefined : String(o.maxLength),
      autofocus: o.autoFocus ? '' : undefined,
      'aria-busy': loading ? 'true' : undefined,
    })
    .style(o.style ?? {})
    .disabled(o.disabled ?? false)
    .value(o.value)
  if (onInput) area = area.on('input', ({ value }) => onInput(value))
  if (onSend)
    area = area.on(
      'keydown',
      ({ key, shift, composing }) =>
        key === 'Enter' && !composing && !loading && (mobile ? shift : !shift) ? onSend : undefined,
      { preventDefault: true },
    )
  return area
}

// ---------------------------------------------------------------------------
// ChatInputArea
// ---------------------------------------------------------------------------

export interface ChatInputAreaProps<Msg> extends ChatInputAreaInnerProps<Msg> {
  readonly key?: string
  /** Fills the nearest positioned ancestor; otherwise a bottom DraggablePanel. Lobe's default is true. */
  readonly expand?: boolean
  /** Sent with `false` after each send, as Lobe's `setExpand(false)`. */
  readonly onExpandChange?: (expand: boolean) => NoInfer<Msg>
  readonly topAddons?: View.Input<Msg>
  readonly bottomAddons?: View.Input<Msg>
  readonly heights?: {
    readonly headerHeight?: number
    readonly inputHeight?: number
    readonly maxHeight?: number
    readonly minHeight?: number
  }
  /** Committed panel height after a drag. */
  readonly onSizeChange?: (height: number) => NoInfer<Msg>
  readonly textareaClassName?: string
}

/**
 * Lobe `ChatInputArea`: addons around a ChatInputAreaInner, full height while expanded or in a
 * resizable bottom panel. Sending also reports `onExpandChange(false)`, as a separate message
 * that only follows when no `onSend` is given; put both changes in the parent's send handler.
 */
export function ChatInputArea<Msg>(h: Html.H<Msg>, o: ChatInputAreaProps<Msg>) {
  const expand = o.expand ?? true
  const heights = o.heights ?? {}
  const content = h.section
    .class(c.area.container, 'lobe-chat-chat-input-area__content')
    .style({ minHeight: px(heights.minHeight) })
    .children(
      o.topAddons,
      h.div
        .class(c.area.textarea, 'lobe-chat-chat-input-area__textarea-wrapper')
        .children(
          ChatInputAreaInner(h, {
            ...o,
            onSend: o.onSend ?? o.onExpandChange?.(false),
            className: o.textareaClassName,
            style: undefined,
          }),
        ),
      o.bottomAddons,
    )
  if (expand)
    return h.div
      .class(c.area.fullscreen, 'lobe-chat-chat-input-area', o.className)
      .attr('data-expand', '')
      .style({ insetBlockStart: px(heights.headerHeight), ...o.style })
      .children(content)
  const { onSizeChange } = o
  return DraggablePanel(h, {
    key: o.key,
    className: `lobe-chat-chat-input-area ${o.className ?? ''}`,
    placement: 'bottom',
    defaultSize: { height: heights.inputHeight ?? 200, width: '100%' },
    minHeight: heights.minHeight,
    maxHeight: heights.maxHeight,
    onSizeChange: onSizeChange && ((_, size) => onSizeChange(Number(size.height))),
    children: content,
  })
}

// ---------------------------------------------------------------------------
// ChatInputActionBar and ChatSendButton
// ---------------------------------------------------------------------------

export interface ChatInputActionBarProps<Msg> {
  readonly leftAddons?: View.Input<Msg>
  readonly rightAddons?: View.Input<Msg>
  readonly mobile?: boolean
  readonly padding?: number | string
  readonly className?: string
  readonly style?: Html.Style
}

/** Lobe `ChatInputActionBar`: tools on the left, which scroll sideways when crowded, and actions on the right. */
export function ChatInputActionBar<Msg>(h: Html.H<Msg>, o: ChatInputActionBarProps<Msg> = {}) {
  const gap = o.mobile ? 0 : 4
  return Flexbox(h.div, {
    horizontal: true,
    align: 'center',
    justify: 'space-between',
    flex: 'none',
    padding: o.padding ?? '0 16px',
    style: o.style,
  })
    .class(c.bar.root, 'lobe-chat-chat-input-action-bar', o.className)
    .children(
      Flexbox(h.div, { horizontal: true, align: 'center', flex: 1, gap })
        .class(c.bar.left, 'lobe-chat-chat-input-action-bar__left')
        .children(o.leftAddons),
      Flexbox(h.div, { horizontal: true, align: 'center', flex: 0, gap, justify: 'flex-end' })
        .class('lobe-chat-chat-input-action-bar__right')
        .children(o.rightAddons),
    )
}

export interface ChatSendButtonProps<Msg> {
  readonly loading?: boolean
  readonly onSend?: NoInfer<Msg>
  readonly onStop?: NoInfer<Msg>
  readonly leftAddons?: View.Input<Msg>
  readonly rightAddons?: View.Input<Msg>
  /** `warp` is Lobe's spelling of the Shift+Enter hint. */
  readonly texts?: { readonly send?: string; readonly stop?: string; readonly warp?: string }
  readonly className?: string
  readonly style?: Html.Style
}

/** Lobe `ChatSendButton`: the key hint and Send, which becomes a spinning Stop while `loading`. */
export function ChatSendButton<Msg>(h: Html.H<Msg>, o: ChatSendButtonProps<Msg> = {}) {
  const send = o.texts?.send || 'Send'
  return Flexbox(h.div, {
    horizontal: true,
    align: 'end',
    distribution: 'space-between',
    flex: 'none',
    gap: 8,
    paddingInline: 16,
    style: o.style,
  })
    .class('lobe-chat-chat-send-button', o.className)
    .children(
      Flexbox(h.div, { horizontal: true, align: 'center', gap: 8 })
        .class('lobe-chat-chat-send-button__left')
        .children(o.leftAddons),
      Flexbox(h.div, { horizontal: true, align: 'center', gap: 8 })
        .class('lobe-chat-chat-send-button__right')
        .children(
          Flexbox(h.div, { horizontal: true, gap: 4 })
            .class(c.hint, 'lobe-chat-chat-send-button__hint')
            .attr('aria-hidden', 'true')
            .children(
              Icon(h, { icon: enterIcon }),
              h.span(send),
              h.span('/'),
              Flexbox(h.div, { horizontal: true }).children(Icon(h, { icon: shiftIcon }), Icon(h, { icon: enterIcon })),
              h.span(o.texts?.warp || 'Warp'),
            ),
          o.rightAddons,
          o.loading
            ? Button(h, {
                label: o.texts?.stop || 'Stop',
                icon: Icon(h, { icon: loader, spin: true, size: 'small' }),
                onPress: o.onStop,
              })
                .class('lobe-chat-chat-send-button__stop')
            : Button(h, { label: send, variant: 'primary', onPress: o.onSend })
                .class('lobe-chat-chat-send-button__send')
                .attr('aria-keyshortcuts', 'Enter'),
        ),
    )
}

// ---------------------------------------------------------------------------
// ChatHeader and ChatHeaderTitle
// ---------------------------------------------------------------------------

type Sides<T> = { readonly left?: T; readonly center?: T; readonly right?: T }

export interface ChatHeaderProps<Msg> {
  readonly left?: View.Input<Msg>
  readonly right?: View.Input<Msg>
  /** Centered between the sides. */
  readonly children?: View.Input<Msg>
  readonly showBackButton?: boolean
  readonly onBackClick?: NoInfer<Msg>
  readonly backLabel?: string
  readonly gap?: number
  readonly gaps?: Sides<number>
  readonly classNames?: Sides<string>
  readonly styles?: Sides<Html.Style>
  readonly className?: string
  readonly style?: Html.Style
}

/** Lobe `ChatHeader`: a 52px bar with left, center and right slots and an optional back button. */
export function ChatHeader<Msg>(h: Html.H<Msg>, o: ChatHeaderProps<Msg> = {}) {
  const gaps = o.gaps ?? {}
  const children = o.children
  return Flexbox(h.header, {
    horizontal: true,
    align: 'center',
    distribution: 'space-between',
    gap: o.gap ?? 16,
    height: 52,
    paddingInline: 16,
    width: '100%',
    style: o.style,
  })
    .class(c.header.root, 'lobe-chat-chat-header', o.className)
    .children(
      Flexbox(h.div, {
        horizontal: true,
        align: 'center',
        flex: 1,
        gap: gaps.left || 12,
        justify: 'flex-start',
        paddingInline: '8px 0',
        style: o.styles?.left,
      })
        .class(c.header.left, 'lobe-chat-chat-header__left', o.classNames?.left)
        .children(
          o.showBackButton &&
            h.span
              .class('lobe-chat-chat-header__back')
              .style({ marginRight: `${gaps.left ? -gaps.left / 2 : -6}px` })
              .children(ActionIcon(h, { icon: backIcon, label: o.backLabel ?? 'Back', onClick: o.onBackClick })),
          o.left,
        ),
      children !== undefined &&
        children !== null &&
        children !== false &&
        Flexbox(h.div, { horizontal: true, align: 'center', gap: gaps.center || 8, justify: 'center', style: o.styles?.center })
          .class(c.header.center, 'lobe-chat-chat-header__center', o.classNames?.center)
          .children(children),
      Flexbox(h.div, { horizontal: true, align: 'center', flex: 'none', gap: gaps.right || 8, justify: 'flex-end', style: o.styles?.right })
        .class(c.header.right, 'lobe-chat-chat-header__right', o.classNames?.right)
        .children(o.right),
    )
}

export interface ChatHeaderTitleProps<Msg> {
  readonly title: View.Input<Msg>
  readonly desc?: View.Input<Msg>
  readonly tag?: View.Input<Msg>
}

/** Lobe `ChatHeader.Title`: an ellipsized title with an optional tag and description line. */
export function ChatHeaderTitle<Msg>(h: Html.H<Msg>, o: ChatHeaderTitleProps<Msg>) {
  const tag =
    o.tag !== undefined &&
    o.tag !== null &&
    o.tag !== false &&
    Flexbox(h.div, { horizontal: true, align: 'baseline', flex: 'none' }).class('lobe-chat-chat-header__tag').children(o.tag)
  if (o.desc !== undefined && o.desc !== null && o.desc !== false && o.desc !== '')
    return Flexbox(h.div, { flex: 1, gap: 4 })
      .class(c.title.container, 'lobe-chat-chat-header__title')
      .children(
        Flexbox(h.div, { horizontal: true, align: 'center', flex: 1, gap: 8 })
          .class(c.title.row)
          .children(h.div.class(c.title.titleWithDesc, 'lobe-chat-chat-header__title-text').children(o.title), tag),
        Flexbox(h.div, { horizontal: true, align: 'center', width: '100%' })
          .class(c.title.desc, 'lobe-chat-chat-header__desc')
          .children(o.desc),
      )
  return Flexbox(h.div, { horizontal: true, align: 'center', flex: 1, gap: 8 })
    .class(c.title.container, 'lobe-chat-chat-header__title')
    .children(h.div.class(c.title.title, 'lobe-chat-chat-header__title-text').children(o.title), tag)
}

// ---------------------------------------------------------------------------
// BackBottom
// ---------------------------------------------------------------------------

// Follows the scroll container's position and scrolls it to the end on click.
const Follow = Mount.makeStream(
  'BackBottom.Follow',
  { args: { target: Schema.String, visibilityHeight: Schema.Number } },
  (button: HTMLElement, _initial, changes) =>
    changes.pipe(
      Stream.switchMap(({ target, visibilityHeight }) =>
        Stream.callback<never>(() =>
          Effect.acquireRelease(
            Effect.sync(() => {
              const scroller = button.ownerDocument.getElementById(target)
              if (!scroller) return () => {}
              const update = () => {
                const visible =
                  scroller.scrollTop > 0 &&
                  scroller.scrollTop + scroller.clientHeight + visibilityHeight < scroller.scrollHeight
                button.toggleAttribute('data-visible', visible)
                button.tabIndex = visible ? 0 : -1
              }
              const toBottom = () => scroller.scrollTo({ behavior: 'smooth', left: 0, top: scroller.scrollHeight })
              const resize = new ResizeObserver(update)
              resize.observe(scroller)
              for (const child of scroller.children) resize.observe(child)
              const mutations = new MutationObserver(update)
              mutations.observe(scroller, { childList: true, subtree: true, characterData: true })
              scroller.addEventListener('scroll', update, { passive: true })
              button.addEventListener('click', toBottom)
              update()
              return () => {
                resize.disconnect()
                mutations.disconnect()
                scroller.removeEventListener('scroll', update)
                button.removeEventListener('click', toBottom)
              }
            }),
            (stop) => Effect.sync(stop),
          ),
        ),
      ),
    ),
)

export interface BackBottomProps<Msg> {
  /** `id` of the scrolling element, such as the message list's viewport. */
  readonly target: string
  readonly visibilityHeight?: number
  readonly text?: string
  readonly onClick?: NoInfer<Msg>
  readonly className?: string
  readonly style?: Html.Style
}

/**
 * Lobe `BackBottom`: a floating button that appears once the target is scrolled more than
 * `visibilityHeight` above its end and scrolls it back smoothly. Place it in a positioned
 * ancestor of the target.
 */
export function BackBottom<Msg>(h: Html.H<Msg>, o: BackBottomProps<Msg>) {
  const parts = controls.buttonParts
  const button = h.button
    .class(c.back, 'lobe-chat-back-bottom', o.className)
    .attrs({ type: 'button', 'data-size': 'small', 'data-shape': 'round', 'data-variant': 'secondary' })
    .style(o.style ?? {})
    .onMount(Follow({ target: o.target, visibilityHeight: o.visibilityHeight ?? 240 }))
  return (o.onClick === undefined ? button : button.on('click', o.onClick)).children(
    h.span
      .class(parts.icon)
      .children(h.span.class(parts.glyph).children(Icon(h, { icon: listEndIcon, size: 'small' }))),
    o.text || 'Back to bottom',
  )
}
