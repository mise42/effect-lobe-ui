// Adapted from Lobe UI 6.31 Carousel and useScrollTrack (MIT, see LICENSE.lobe-ui).
import { Effect, Queue, Schema, Stream } from 'effect'
import { Mount, UiSchema, type View } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { Icon } from '../actions'
import { classes as c } from '../../lib/styles/carousel'

export type CarouselLayout = 'slide' | 'scroll'
export interface CarouselRef {
  goTo(index: number): void
  next(): void
  prev(): void
}
export interface CarouselArrowRenderProps<Msg> {
  readonly direction: 'prev' | 'next'
  readonly disabled: boolean
  readonly 'aria-label': string
  readonly className: string
  /** Already wired for activation and disabled state. */
  readonly button: Html.Element<Msg, never, Html.EventsOf<'button'>, HTMLButtonElement, 'button'>
}
export interface CarouselProps<Msg> {
  readonly key?: string
  readonly children?: readonly View.Input<Msg>[]
  readonly className?: string
  readonly ariaLabel?: string
  readonly style?: Readonly<Record<string, string>>
  readonly layout?: CarouselLayout
  readonly defaultIndex?: number
  readonly index?: number
  readonly onIndexChange?: (index: number) => NoInfer<Msg>
  readonly ref?: Ref
  readonly arrows?: boolean
  readonly arrowRender?: (props: CarouselArrowRenderProps<Msg>) => View.Input<Msg>
  readonly dots?: boolean
  readonly adaptiveHeight?: boolean
  readonly loop?: boolean
  readonly autoplay?: boolean | number
  readonly pauseOnHover?: boolean
  readonly slideGap?: number
  readonly snap?: 'none' | 'proximity' | 'mandatory'
}

type Ref = (api: CarouselRef | null) => void
const Props = Schema.Struct({
  index: Schema.UndefinedOr(Schema.Number),
  defaultIndex: Schema.Number,
  count: Schema.Number,
  scroll: Schema.Boolean,
  loop: Schema.Boolean,
  adaptive: Schema.Boolean,
  interval: Schema.Number,
  pauseOnHover: Schema.Boolean,
  ref: Schema.UndefinedOr(Schema.declare<Ref>((v): v is Ref => typeof v === 'function')),
})
const Msg = UiSchema.TaggedEnum({
  Go: { index: Schema.Number },
  Hover: { hovered: Schema.Boolean },
  Edges: { prev: Schema.Boolean, next: Schema.Boolean },
  Settled: { index: Schema.Number },
})
const Events = UiSchema.TaggedEnum({ Changed: { index: Schema.Number } })
const clamp = (index: number, count: number) => Math.max(0, Math.min(index, count - 1))

const Viewport = Mount.makeStream(
  'CarouselViewport',
  {
    args: { ...Props.fields, current: Schema.Number, delay: Schema.Number },
  },
  (node: HTMLElement, initial, changes) =>
    Stream.callback<typeof Msg.Type>((queue) =>
      Effect.gen(function* () {
        const track = node.firstElementChild as HTMLElement
        const slides = () => Array.from(track.children) as HTMLElement[]
        const send = (message: typeof Msg.Type) => Queue.offerUnsafe(queue, message)
        let args = initial
        let last = initial.index ?? initial.defaultIndex
        let timer: number | undefined
        let settle: number | undefined
        let start: PointerEvent | undefined
        const nearest = () => {
          let best = 0,
            distance = Infinity
          slides().forEach((slide, i) => {
            const d = Math.abs(slide.offsetLeft - track.offsetLeft - track.scrollLeft)
            if (d < distance) {
              best = i
              distance = d
            }
          })
          return best
        }
        const goTo = (index: number, behavior: ScrollBehavior = 'smooth') => {
          if (!args.scroll) return void send(Msg.Go({ index }))
          const slide = slides()[clamp(index, args.count)]
          if (slide) track.scrollTo({ left: slide.offsetLeft - track.offsetLeft, behavior })
        }
        const step = (delta: number) => goTo((args.scroll ? nearest() : args.current) + delta)
        const api: CarouselRef = { goTo, next: () => step(1), prev: () => step(-1) }
        const measure = () => {
          if (args.scroll)
            send(
              Msg.Edges({
                prev: track.scrollLeft > 4,
                next: track.scrollLeft + track.clientWidth < track.scrollWidth - 4,
              }),
            )
          else if (args.adaptive) {
            const slide = slides()[args.current]
            node.style.height = slide ? `${slide.offsetHeight}px` : ''
          }
        }
        const observer = new ResizeObserver(measure)
        const controller = new AbortController()
        const options = { signal: controller.signal }
        track.addEventListener(
          'scroll',
          () => {
            if (!args.scroll) return
            measure()
            clearTimeout(settle)
            settle = window.setTimeout(() => {
              const index = nearest()
              if (index !== last) {
                last = index
                send(Msg.Settled({ index }))
              }
            }, 120)
          },
          options,
        )
        node.addEventListener(
          'click',
          (event) => {
            const button =
              event.target instanceof Element && event.target.closest<HTMLElement>('[data-carousel-step]')
            if (button && button.closest('.lobe-carousel__viewport') === node)
              step(Number(button.dataset.carouselStep))
          },
          options,
        )
        node.addEventListener(
          'pointerdown',
          (e) => {
            if (!args.scroll && e.pointerType !== 'mouse') start = e
          },
          options,
        )
        node.addEventListener(
          'pointercancel',
          () => {
            start = undefined
          },
          options,
        )
        node.addEventListener(
          'pointerup',
          (e) => {
            if (!start || start.pointerId !== e.pointerId) return
            const delta = e.clientX - start.clientX
            start = undefined
            if (Math.abs(delta) >= 40) step(delta < 0 ? 1 : -1)
          },
          options,
        )
        yield* Effect.addFinalizer(() =>
          Effect.sync(() => {
            clearTimeout(timer)
            clearTimeout(settle)
            observer.disconnect()
            controller.abort()
            args.ref?.(null)
          }),
        )
        let mounted = false
        yield* Effect.forkScoped(
          Stream.runForEach(changes, (next) =>
            Effect.sync(() => {
              const old = args
              args = next
              const layout = !mounted || old.scroll !== args.scroll
              const changed = layout || old.count !== args.count || old.current !== args.current
              if (layout) {
                clearTimeout(settle)
                start = undefined
              }
              if (changed || old.delay !== args.delay) {
                clearTimeout(timer)
                if (args.delay) timer = window.setTimeout(api.next, args.delay)
              }
              if (changed || old.adaptive !== args.adaptive) {
                observer.disconnect()
                if (args.scroll || !args.adaptive) node.style.height = ''
                const target = args.scroll ? track : args.adaptive ? slides()[args.current] : undefined
                if (target) observer.observe(target)
                measure()
              }
              if (args.scroll) {
                if (layout && initial.defaultIndex) goTo(initial.defaultIndex, 'auto')
                if (
                  (layout || old.index !== args.index) &&
                  args.index !== undefined &&
                  args.index !== nearest()
                )
                  goTo(args.index)
              }
              if (!mounted || old.ref !== args.ref) {
                if (mounted) old.ref?.(null)
                args.ref?.(api)
              }
              mounted = true
            }),
          ),
        )
      }),
    ),
)

const Slides = Html.component({
  name: 'Carousel',
  props: Props,
  message: Msg,
  events: Events,
  model: Schema.Struct({
    index: Schema.Number,
    hovered: Schema.Boolean,
    prev: Schema.Boolean,
    next: Schema.Boolean,
  }),
}).make({
  init: ({ props }) => ({
    index: props.index ?? props.defaultIndex,
    hovered: false,
    prev: false,
    next: false,
  }),
  update: {
    Go: ($, { index }) => {
      const { count, loop } = $.props
      const next = loop && count ? ((index % count) + count) % count : clamp(index, count)
      if (next === clamp($.props.index ?? $.model.index, count)) return $.evolve({})
      return $.evolve({ index: next }).emit(Events.Changed({ index: next }))
    },
    Hover: ($, { hovered }) => $.evolve({ hovered }),
    Edges: ($, { prev, next }) => $.evolve({ prev, next }),
    Settled: ($, { index }) => $.evolve({}).emit(Events.Changed({ index })),
  },
  parts: (p, m) => {
    const { scroll, count, index, loop, interval, pauseOnHover } = p.props
    const current = clamp(index ?? m.index, count)
    const playing = interval !== 0 && !(pauseOnHover && m.hovered)
    const end = !loop && current >= count - 1
    const delay = !scroll && playing && count > 1 && !end ? interval : 0
    return {
      current,
      playing,
      prev: scroll ? m.prev : loop || current > 0,
      next: scroll ? m.next : !end,
      root: p.part('div', (b) =>
        b.on('pointerenter', Msg.Hover({ hovered: true })).on('pointerleave', Msg.Hover({ hovered: false })),
      ),
      viewport: p.part('div', (b) => b.onMount(Viewport({ ...p.props, current, delay }))),
      dot: p.part('button', (b, index: number) => b.on('click', Msg.Go({ index }))),
    }
  },
})

export function Carousel<Msg>(h: Html.H<Msg>, options: CarouselProps<Msg>) {
  const {
    key,
    children: items = [],
    index,
    defaultIndex = 0,
    layout = 'slide',
    loop = true,
    autoplay = false,
    pauseOnHover = true,
    adaptiveHeight = false,
    ref,
    slideGap = 8,
    snap = 'proximity',
    onIndexChange,
  } = options
  const scroll = layout === 'scroll'
  const children = items.filter((item) => item != null && item !== false)
  const count = children.length
  const showArrows = (options.arrows ?? scroll) && count > 1
  return Slides(h, {
    key,
    props: {
      index,
      defaultIndex,
      count,
      scroll,
      loop,
      interval: autoplay === true ? 5000 : autoplay || 0,
      pauseOnHover,
      adaptive: adaptiveHeight,
      ref,
    },
    onEmit: onIndexChange && { Changed: ({ index }) => onIndexChange(index) },
    view: ({ root, viewport, dot, current, playing, prev, next }) => {
      const arrow = (direction: 'prev' | 'next') => {
        const back = direction === 'prev'
        const disabled = !(back ? prev : next)
        const label = back ? 'Previous slide' : 'Next slide'
        const className = `lobe-carousel__${direction}`
        const button = h.button
          .attrs({
            type: 'button',
            'aria-label': label,
            'aria-disabled': disabled ? 'true' : undefined,
            'data-carousel-step': back ? '-1' : '1',
          })
          .disabled(disabled)
        const custom = options.arrowRender?.({ direction, disabled, className, 'aria-label': label, button })
        if (custom !== undefined) return custom
        return button
          .class(
            className,
            'el-action-icon el-carousel-arrow',
            c[direction],
            scroll && disabled ? c.hidden : '',
          )
          .children(Icon(h, { size: 16, icon: [['path', { d: back ? 'm15 18-6-6 6-6' : 'm9 18 6-6-6-6' }]] }))
      }
      return root(h.div)
        .class('lobe-carousel', scroll ? c.scrollRoot : c.root, options.className)
        .style(options.style ?? {})
        .attrs({
          role: 'region',
          'aria-roledescription': 'carousel',
          'aria-label': options.ariaLabel,
          'data-layout': layout,
        })
        .children(
          viewport(h.div)
            .class('lobe-carousel__viewport', scroll ? c.scrollViewport : c.viewport)
            .children(
              h.div
                .class('lobe-carousel__track', scroll ? c.scrollTrack : adaptiveHeight ? c.adaptive : c.track)
                .attrs({
                  tabindex: scroll ? '0' : undefined,
                  'aria-live': scroll ? undefined : playing ? 'off' : 'polite',
                  style: scroll
                    ? `gap:${slideGap}px;${snap === 'none' ? '' : `scroll-snap-type:x ${snap}`}`
                    : `transform:translateX(-${current * 100}%)`,
                })
                .children(
                  children.map((slide, i) => {
                    const hidden = !scroll && i !== current
                    return h.div
                      .class('lobe-carousel__slide', scroll ? c.scrollSlide : c.slide)
                      .attrs({
                        role: 'group',
                        'aria-roledescription': 'slide',
                        'aria-label': `${i + 1} of ${count}`,
                        'aria-hidden': hidden ? 'true' : undefined,
                        inert: hidden ? '' : undefined,
                      })
                      .children(slide)
                  }),
                ),
              showArrows && arrow('prev'),
              showArrows && arrow('next'),
            ),
          !scroll &&
            options.dots !== false &&
            count > 1 &&
            h.div.class('lobe-carousel__dots', c.dots).children(
              children.map((_, i) =>
                dot(h.button, i)
                  .class('lobe-carousel__dot', c.dot)
                  .attrs({
                    type: 'button',
                    'aria-label': `Go to slide ${i + 1}`,
                    'aria-current': i === current ? 'true' : undefined,
                  }),
              ),
            ),
        )
    },
  })
}
