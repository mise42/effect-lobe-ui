// Adapted from Lobe UI 6.31 SortableList (MIT, see LICENSE.lobe-ui).
import { Effect } from 'effect'
import { Component, Mount, type View } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { SortableList as KitList } from 'effect/ui/kit'
import { classes } from '../../lib/styles/sortable-list'
import { Icon, type IconNode } from '../actions'
import { Flexbox, type FlexboxOptions } from '../layout/index'

export interface SortableListItem {
  readonly id: string | number
}

type Renderer<Msg, T> = (
  item: T,
  parts: {
    Item: (
      options: FlexboxOptions & {
        variant?: 'borderless' | 'outlined' | 'filled'
        className?: string
        children: View.Input<Msg>
      },
    ) => View.Content<Msg>
    DragHandle: (options?: { label?: string; className?: string }) => View.Content<Msg>
  },
) => View.Content<Msg>

export interface SortableListProps<
  Msg,
  T extends SortableListItem = SortableListItem,
> extends FlexboxOptions {
  readonly key?: string
  readonly items: readonly T[]
  readonly onChange: (items: T[]) => NoInfer<Msg>
  readonly renderItem: Renderer<Msg, T>
  readonly renderOverlay?: Renderer<Msg, T>
  readonly gap?: number
  readonly className?: string
  readonly ariaLabel?: string
}

const grip: IconNode = [5, 12, 19].flatMap((cy) => [9, 15].map((cx) => ['circle', { cx, cy, r: 1 }] as const))

// Kit also allows dragging the row body and click-to-pick. Lobe activates only
// from a handle, and a pointer click without travel must leave the list idle.
const HandleOnly = Mount.make('SortableHandleOnly', {}, (root: HTMLElement) =>
  Effect.gen(function* () {
    const controller = new AbortController()
    const { signal } = controller
    const handle = (event: Event) =>
      (event.target as Element).closest<HTMLButtonElement>('.lobe-sortable-list__drag-handle')
    root.addEventListener(
      'pointerdown',
      (event) => {
        if (handle(event)) return
        const row = (event.target as Element).closest('.lobe-sortable-list__item')
        row?.addEventListener('pointerdown', stopRowDrag, { once: true, signal })
      },
      { signal, capture: true },
    )
    function stopRowDrag(event: Event) {
      if (!handle(event)) event.stopPropagation()
    }
    // Effect delegates clicks in the capture phase at the host container.
    root.ownerDocument.addEventListener(
      'click',
      (event) => {
        if (event.detail && root.contains(event.target as Node) && handle(event)) event.stopPropagation()
      },
      { signal, capture: true },
    )
    root.addEventListener(
      'keydown',
      (event) => {
        const button = handle(event)
        if (event.key === 'Tab' && button?.getAttribute('aria-pressed') === 'true') {
          event.preventDefault()
          button.click()
        }
      },
      { signal },
    )
    return yield* Effect.never.pipe(
      Effect.ensuring(Effect.sync(() => controller.abort())),
      Effect.as(Component.noop),
    )
  }),
)

/** Return one Item per row. Its Item and DragHandle are bound to the row ID. */
export function SortableList<Msg, T extends SortableListItem>(
  h: Html.H<Msg>,
  options: SortableListProps<Msg, T>,
) {
  const { items, renderItem, renderOverlay = renderItem, gap = 8 } = options
  const ids = items.map(({ id }) => `${typeof id}:${id}`)
  return KitList(h, {
    key: options.key,
    props: { items: ids },
    onEmit: ({ from, to }) => {
      const next = [...items]
      next.splice(to, 0, ...next.splice(from, 1))
      return options.onChange(next)
    },
    view: (list) => {
      const render = (index: number, overlay: boolean) => {
        const item = items[index]
        const id = ids[index]
        return (overlay ? renderOverlay : renderItem)(item, {
          Item: ({
            variant = 'borderless',
            className,
            children,
            horizontal = true,
            align = 'center',
            gap = 4,
            ...layout
          }) => {
            const row = h.li
              .class(Html.classNames('lobe-sortable-list__item', classes[variant], className))
              .attr('data-variant', variant)
            const element = Flexbox(row, { horizontal, align, gap, ...layout })
            return (overlay ? element : list.item({ element, id })).children(children)
          },
          DragHandle: ({ label = `Reorder ${item.id}`, className } = {}) => {
            const button = h.button
              .class(Html.classNames('el-action-icon lobe-sortable-list__drag-handle', className))
              .attrs({ 'aria-label': label, 'data-size': 'small', 'data-cypress': 'draggable-handle' })
            return (overlay ? button : list.handle({ element: button, id })).children(
              Icon(h, { icon: grip, size: 'small' }),
            )
          },
        })
      }
      const a = list.announcement
      const instructions =
        a?._tag === 'PickedUp' ? ' Use up and down arrows to move, Space to drop, Escape to cancel.' : ''
      return h.div
        .class('el-sortable')
        .onMount(HandleOnly())
        .children(
          list
            .list(
              Flexbox(h.ul.class(Html.classNames('lobe-sortable-list', classes.list, options.className)), {
                ...options,
                gap,
              }),
            )
            .attr('aria-label', options.ariaLabel)
            .children(items.map((_, i) => render(i, false))),
          list
            .preview(h.ul.class('el-sortable-preview').attr('inert', ''))
            ?.children(render(list.moving!.from, true)),
          list
            .status(h.div.class('el-sortable-status'))
            .children(
              a
                ? `${items[ids.indexOf(a.id)].id}: ${a._tag}, ${a.position} of ${a.count}.${instructions}`
                : '',
            ),
        )
    },
  })
}
