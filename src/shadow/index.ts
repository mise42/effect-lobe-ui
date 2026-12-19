import { Effect, Queue, Schema, Stream } from 'effect'
import { Component, Mount } from 'effect/ui'
import type { Html } from 'effect/ui/html'
import { classes } from '../../lib/styles/shadow'
import { Flexbox, type FlexboxOptions } from '../layout/index'

type Visibility = 'auto' | 'always' | 'never'

export interface MaskShadowOptions extends FlexboxOptions {
  readonly position?: 'top' | 'bottom' | 'left' | 'right'
  readonly size?: number
  /** Lobe 6.31 forwards this attribute without changing the mask. */
  readonly visibility?: Visibility
}

export function MaskShadow<Msg>(h: Html.H<Msg>, options: MaskShadowOptions = {}) {
  const { position = 'bottom', size = 40, visibility, style, ...flex } = options
  return Flexbox(h.div, { ...flex, style: { '--mask-shadow-size': `${size}%`, ...style } })
    .class('lobe-mask-shadow', classes.mask[position])
    .attrs({ 'data-position': position, visibility })
}

export interface ScrollShadowVisibility {
  readonly top: boolean
  readonly bottom: boolean
  readonly left: boolean
  readonly right: boolean
}

export interface ScrollShadowOptions<Msg> extends FlexboxOptions {
  readonly orientation?: 'vertical' | 'horizontal'
  readonly size?: number
  readonly offset?: number
  readonly visibility?: Visibility
  readonly hideScrollBar?: boolean
  readonly isEnabled?: boolean
  readonly onVisibilityChange?: (visibility: ScrollShadowVisibility) => Msg
}

type Edge = keyof typeof classes.edge

const Overflow = Mount.makeStream(
  'ScrollShadow',
  { args: { vertical: Schema.Boolean, offset: Schema.Number } },
  (node: HTMLElement, initial, changes) =>
    Stream.callback<ScrollShadowVisibility>((queue) =>
      Effect.gen(function* () {
        let { vertical, offset } = initial
        let edge: Edge | undefined
        const clear = () => {
          if (!edge) return
          node.removeAttribute(`data-${edge}-scroll`)
          node.classList.remove(classes.edge[edge])
        }
        const sync = () => {
          const position = vertical ? node.scrollTop : node.scrollLeft
          const range = vertical ? node.scrollHeight - node.clientHeight : node.scrollWidth - node.clientWidth
          const start = range > 0 && position > offset
          const end = range > 0 && range - position > offset
          let next: Edge | undefined
          if (start && end) next = vertical ? 'top-bottom' : 'left-right'
          else if (start) next = vertical ? 'top' : 'left'
          else if (end) next = vertical ? 'bottom' : 'right'
          if (edge === next) {
            // A new class list from the view can replace the measured edge.
            if (edge && !node.classList.contains(classes.edge[edge])) node.classList.add(classes.edge[edge])
            return
          }
          clear()
          edge = next
          if (edge) {
            node.setAttribute(`data-${edge}-scroll`, 'true')
            node.classList.add(classes.edge[edge])
          }
          Queue.offerUnsafe(queue, {
            top: vertical && start,
            bottom: vertical && end,
            left: !vertical && start,
            right: !vertical && end,
          })
        }
        const resize = new ResizeObserver(sync)
        const mutation = new MutationObserver(sync)
        mutation.observe(node, {
          childList: true,
          characterData: true,
          subtree: true,
          attributeFilter: ['class', 'style', 'hidden'],
        })
        resize.observe(node)
        node.addEventListener('scroll', sync)
        window.addEventListener('resize', sync)
        yield* Effect.addFinalizer(() =>
          Effect.sync(() => {
            mutation.disconnect()
            resize.disconnect()
            node.removeEventListener('scroll', sync)
            window.removeEventListener('resize', sync)
            clear()
          }),
        )
        yield* Effect.forkScoped(
          Stream.runForEach(changes, (args) =>
            Effect.sync(() => {
              vertical = args.vertical
              offset = args.offset
              sync()
            }),
          ),
        )
      }),
    ),
)

export function ScrollShadow<Msg>(h: Html.H<Msg>, options: ScrollShadowOptions<Msg> = {}) {
  const {
    orientation = 'vertical',
    size,
    offset = 8,
    visibility = 'auto',
    hideScrollBar,
    isEnabled = true,
    onVisibilityChange,
    style,
    ...flex
  } = options
  const vertical = orientation === 'vertical'
  const root = Flexbox(h.div, {
    ...flex,
    style: {
      '--scroll-shadow-size': size === undefined ? undefined : `${size}%`,
      ...style,
    },
  })
    .class('lobe-scroll-shadow', classes[orientation], hideScrollBar && classes.hidden)
    .attr('data-orientation', orientation)
  if (visibility === 'always') {
    const edge = vertical ? 'top-bottom' : 'left-right'
    return root.class(classes.edge[edge]).attr(`data-${edge}-scroll`, 'true')
  }
  if (!isEnabled || visibility === 'never') return root
  return root.onMount(
    Mount.map(Overflow({ vertical, offset }), (state) =>
      onVisibilityChange ? onVisibilityChange(state) : Component.noop,
    ),
  )
}
