// Adapted from Lobe UI 6.31 Anchor (MIT, see LICENSE.lobe-ui).
import { Effect, Queue, Schema, Stream } from 'effect'
import { Component, Mount, type View } from 'effect/ui'
import type { Html } from 'effect/ui/html'
import { classes } from '../../lib/styles/anchor'

export interface AnchorItem<Msg> {
  readonly key: string
  readonly href: string
  readonly title: View.Input<Msg, never>
  readonly children?: readonly AnchorItem<Msg>[]
  /** Cancel navigation while still reporting the click. */
  readonly preventDefault?: boolean
}

export interface AnchorProps<Msg> {
  readonly items: readonly AnchorItem<Msg>[]
  readonly label?: string
  /** Serializable alternative to getContainer. Defaults to the window. */
  readonly containerId?: string
  readonly offset?: number
  /** Omit for scroll tracking; null explicitly clears the controlled selection. */
  readonly activeKey?: string | null
  readonly onChange?: (key: string | null) => Msg
  readonly onClick?: (item: AnchorItem<Msg>) => Msg
}

function targetOf(link: HTMLAnchorElement) {
  const hash = link.getAttribute('href')?.split('#')[1]
  if (!hash) return null
  try {
    return document.getElementById(decodeURIComponent(hash))
  } catch {
    return document.getElementById(hash)
  }
}

const TrackAnchor = Mount.makeStream(
  'TrackAnchor',
  {
    args: {
      containerId: Schema.String,
      offset: Schema.Number,
      activeKey: Schema.UndefinedOr(Schema.NullOr(Schema.String)),
    },
  },
  (nav: HTMLElement, initial, changes) =>
    Stream.callback<string | null>((queue) =>
      Effect.gen(function* () {
        let args = initial
        let container = document.getElementById(args.containerId) ?? window
        let selected = args.activeKey ?? null
        let frame = 0
        let lock: number | undefined
        const links = () => nav.querySelectorAll<HTMLAnchorElement>('a[data-key]')
        const place = () => {
          const marker = nav.querySelector<HTMLElement>('.lobe-anchor__marker')!
          let current: HTMLAnchorElement | undefined
          for (const link of links()) {
            if (link.dataset.key !== selected) {
              link.removeAttribute('aria-current')
              continue
            }
            link.setAttribute('aria-current', 'location')
            current = link
          }
          marker.hidden = !current
          if (current) {
            marker.style.height = `${current.offsetHeight}px`
            marker.style.insetBlockStart = `${current.offsetTop}px`
          }
        }
        const select = (key: string | null) => {
          if (key === selected) return
          if (args.activeKey === undefined) {
            selected = key
            place()
          }
          Queue.offerUnsafe(queue, key)
        }
        const origin = () => (container instanceof HTMLElement ? container.getBoundingClientRect().top : 0)
        const spy = () => {
          if (lock !== undefined) return
          const threshold = origin() + args.offset + 1
          let nearest = -Infinity
          let key = null
          for (const link of links()) {
            const top = targetOf(link)?.getBoundingClientRect().top
            if (top !== undefined && top <= threshold && top >= nearest) {
              nearest = top
              key = link.dataset.key!
            }
          }
          select(key)
        }
        const scroll = () => {
          cancelAnimationFrame(frame)
          frame = requestAnimationFrame(spy)
        }
        const release = () => {
          clearTimeout(lock)
          lock = undefined
          container.removeEventListener('scrollend', release)
        }
        const click = (event: MouseEvent) => {
          const link =
            event.target instanceof Element && event.target.closest<HTMLAnchorElement>('a[data-key]')
          if (!link) return
          if (link.hasAttribute('data-prevent-default')) event.preventDefault()
          if (
            event.defaultPrevented ||
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey
          )
            return
          const target = targetOf(link)
          if (!target) return
          event.preventDefault()
          const position = container instanceof HTMLElement ? container.scrollTop : container.scrollY
          const top = target.getBoundingClientRect().top - origin() + position - args.offset
          release()
          lock = window.setTimeout(release, 1000)
          container.addEventListener('scrollend', release, { once: true })
          select(link.dataset.key!)
          container.scrollTo({
            top,
            behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
          })
        }
        const detach = () => {
          release()
          cancelAnimationFrame(frame)
          container.removeEventListener('scroll', scroll)
        }
        const resize = new ResizeObserver(place)
        const items = new MutationObserver(() => {
          place()
          spy()
        })
        yield* Effect.addFinalizer(() =>
          Effect.sync(() => {
            detach()
            nav.removeEventListener('click', click)
            resize.disconnect()
            items.disconnect()
          }),
        )
        nav.addEventListener('click', click)
        container.addEventListener('scroll', scroll, { passive: true })
        resize.observe(nav)
        items.observe(nav, {
          subtree: true,
          childList: true,
          attributes: true,
          attributeFilter: ['href', 'data-key'],
        })
        place()
        spy()
        yield* Effect.forkScoped(
          Stream.runForEach(changes, (next) =>
            Effect.sync(() => {
              const moved = next.containerId !== args.containerId
              const rescan = moved || next.offset !== args.offset
              if (moved) {
                detach()
                container = document.getElementById(next.containerId) ?? window
                container.addEventListener('scroll', scroll, { passive: true })
              }
              args = next
              if (args.activeKey !== undefined) selected = args.activeKey
              place()
              if (rescan) spy()
            }),
          ),
        )
      }),
    ),
)

export function Anchor<Msg>(
  h: Html.H<Msg>,
  { items, label, containerId = '', offset = 0, activeKey, onChange, onClick }: AnchorProps<Msg>,
) {
  const list = (entries: readonly AnchorItem<Msg>[], nested: boolean): View.Input<Msg, never> =>
    h.ul.class(nested ? classes.nestedList : classes.list).children(
      ...entries.map((item) => {
        const link = h.a.class(nested ? classes.nestedLink : classes.link).attrs({
          href: item.href,
          title: typeof item.title === 'string' ? item.title : undefined,
          'data-key': item.key,
          'data-prevent-default': item.preventDefault ? '' : undefined,
        })
        return h.li
          .key(item.key)
          .children(
            (onClick ? link.on('click', onClick(item)) : link).children(item.title),
            item.children?.length ? list(item.children, true) : null,
          )
      }),
    )
  return h.nav
    .class(classes.root)
    .attrs({ 'aria-label': label })
    .onMount(
      TrackAnchor({ containerId, offset, activeKey }).pipe(
        Mount.map((key) => (onChange ? onChange(key) : Component.noop)),
      ),
    )
    .children(h.span.class(classes.marker).attrs({ 'aria-hidden': 'true', hidden: '' }), list(items, false))
}
