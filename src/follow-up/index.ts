// Lobe UI 6.31 FollowUp (MIT, see LICENSE.lobe-ui).
import { Effect } from 'effect'
import { Mount, View } from 'effect/ui'
import type { Html } from 'effect/ui/html'
import { classes as c } from '../../lib/styles/follow-up'

export interface FollowUpItem<Msg> {
  readonly key?: string | number
  readonly label: View.Input<Msg>
  readonly message?: string
}

type Part = 'root' | 'title' | 'items' | 'item'
export interface FollowUpProps<Msg> {
  readonly title?: View.Input<Msg>
  readonly items: readonly (string | FollowUpItem<Msg>)[]
  readonly onFollowUp?: (message: string, item: FollowUpItem<Msg>, index: number) => Msg
  readonly className?: string
  readonly style?: Html.Style
  readonly classNames?: Partial<Record<Part, string>>
  readonly styles?: Partial<Record<Part, Html.Style>>
}

// Effect dispatches in capture; keep native bubble listeners on parent cards out of the click.
const isolate = Mount.make('FollowUp.Click', {}, (button: HTMLElement) =>
  Effect.callback<never>(() => {
    const stop = (event: Event) => event.stopPropagation()
    button.addEventListener('click', stop)
    return Effect.sync(() => button.removeEventListener('click', stop))
  }),
)

export function FollowUp<Msg>(h: Html.H<Msg>, options: FollowUpProps<Msg>) {
  const { items, title, onFollowUp, classNames, styles } = options
  if (!items.length) return View.text('')
  return h.div
    .class('lobe-follow-up', c.root, options.className, classNames?.root)
    .style({ ...options.style, ...styles?.root })
    .children(
      title != null &&
        h.span
          .class('lobe-follow-up__title', c.title, classNames?.title)
          .style(styles?.title ?? {})
          .children(title),
      h.div
        .class('lobe-follow-up__items', c.items, classNames?.items)
        .style(styles?.items ?? {})
        .children(
          items.map((raw, index) => {
            const item = typeof raw === 'string' ? { label: raw, message: raw } : raw
            const message = item.message ?? (typeof item.label === 'string' ? item.label : String(index))
            return h.button
              .key(String(item.key ?? `${message}-${index}`))
              .attr('type', 'button')
              .class('lobe-follow-up__item', c.item, classNames?.item)
              .style(styles?.item ?? {})
              .onMount(isolate())
              .on('click', () => onFollowUp?.(message, item, index))
              .children(item.label)
          }),
        ),
    )
}
