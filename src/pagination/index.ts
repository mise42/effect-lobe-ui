import { Schema } from 'effect'
import { UiSchema, type View } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { Button as KitButton, Input as KitInput, Select as KitSelect } from 'effect/ui/kit'
import { classes } from '../../lib/styles/pagination'
import { Icon, type IconNode } from '../actions/index'

export type PaginationSize = 'small' | 'middle'
export type PaginationAlign = 'start' | 'center' | 'end'
export type PaginationItemType = 'page' | 'prev' | 'next' | 'jump-prev' | 'jump-next'

// Lucide 1.94 icons matching @lobehub/ui 6.31 Pagination and Select.
const chevronLeft: IconNode = [['path', { d: 'm15 18-6-6 6-6' }]]
const chevronRight: IconNode = [['path', { d: 'm9 18 6-6-6-6' }]]
const chevronsLeft: IconNode = [
  ['path', { d: 'm11 17-5-5 5-5' }],
  ['path', { d: 'm18 17-5-5 5-5' }],
]
const chevronsRight: IconNode = [
  ['path', { d: 'm6 17 5-5-5-5' }],
  ['path', { d: 'm13 17 5-5-5-5' }],
]
const chevronDown: IconNode = [['path', { d: 'm6 9 6 6 6-6' }]]
const checkGlyph: IconNode = [['path', { d: 'M20 6 9 17l-5-5' }]]

const flag = (on: boolean | undefined) => (on ? '' : undefined)

const getPageCount = (total: number, pageSize: number) =>
  Math.max(1, Math.ceil(Math.max(0, total) / (pageSize > 0 ? pageSize : 10)))

const clampPage = (page: number, pageCount: number) =>
  Math.min(Math.max(Number.isFinite(page) ? Math.trunc(page) : 1, 1), pageCount)

type PaginationEntry = number | 'ellipsis-prev' | 'ellipsis-next'

const getPaginationItems = (
  current: number,
  pageCount: number,
  buffer = 2,
): ReadonlyArray<PaginationEntry> => {
  if (pageCount <= 1) return [1]
  const items: Array<PaginationEntry> = [1]
  const start = Math.max(2, current - buffer)
  const end = Math.min(pageCount - 1, current + buffer)
  if (start > 2) items.push('ellipsis-prev')
  for (let page = start; page <= end; page += 1) items.push(page)
  if (end < pageCount - 1) items.push('ellipsis-next')
  items.push(pageCount)
  return items
}

const SizeSchema = Schema.Literals(['small', 'middle'])

const sizeChangerEvents = UiSchema.TaggedEnum({
  Picked: { value: Schema.String },
})
const sizeChangerMessage = UiSchema.TaggedEnum({
  SetOpen: { open: Schema.Boolean },
  Pick: { value: Schema.String },
})

const SizeChanger = Html.component({
  name: 'PaginationSizeChanger',
  props: Schema.Struct({
    value: Schema.String,
    items: Schema.Array(Schema.Struct({ label: Schema.String, value: Schema.String })),
    disabled: Schema.Boolean,
    size: SizeSchema,
    label: Schema.String,
    className: Schema.optional(Schema.String),
  }),
  model: Schema.Struct({ open: Schema.Boolean }),
  message: sizeChangerMessage,
  events: sizeChangerEvents,
}).make({
  init: () => ({ open: false }),
  onPropsChange: (next, prev) =>
    next.disabled && !prev.disabled ? sizeChangerMessage.SetOpen({ open: false }) : undefined,
  update: {
    SetOpen: ($, { open }) => (open && $.props.disabled ? $.model : $.evolve({ open })),
    Pick: ($, { value }) =>
      $.props.disabled
        ? $.evolve({ open: false })
        : $.evolve({ open: false }).emit(sizeChangerEvents.Picked({ value })),
  },
  view: (h, { open }) => {
    const { value, items, disabled, size, label, className } = h.props
    return KitSelect(h, {
      props: {
        open: open && !disabled,
        value,
        items,
        disabled,
        alignItemWithTrigger: false,
        modal: false,
        align: 'start',
        sideOffset: 4,
        finalFocus: true,
      },
      onEmit: {
        RequestedOpen: () => sizeChangerMessage.SetOpen({ open: true }),
        RequestedClose: () => sizeChangerMessage.SetOpen({ open: false }),
        Picked: ({ value: picked }) =>
          typeof picked === 'string' ? sizeChangerMessage.Pick({ value: picked }) : undefined,
        Settled: () => undefined,
      },
      view: (select) =>
        h.span.class('lobe-pagination__size-wrap').children(
          select
            .trigger(
              h.button
                .class(Html.classNames(classes.sizeTrigger[size], className))
                .attrs({ 'aria-label': label, 'data-size': size }),
            )
            .children(
              select.value(h.span.class(Html.classNames(classes.selectValue, classes.selectValueText))),
              select
                .icon(h.span.class(classes.selectIcon))
                .children(Icon(h, { icon: chevronDown, size: 14 })),
            ),
          select
            .positioner(h.div.class(classes.selectPositioner))
            .children(
              select
                .popup(h.div.class(classes.selectPopup))
                .children(
                  h.div
                    .class(classes.selectList)
                    .children(
                      ...items.map((item) =>
                        select
                          .item({ element: h.div.class(classes.selectItem), value: item.value })
                          .children(
                            select.itemText(h.div).children(item.label),
                            select
                              .itemIndicator({ element: h.span.class(classes.selectIndicator), value: item.value })
                              ?.children(Icon(h, { icon: checkGlyph, size: 14 })),
                          ),
                      ),
                    ),
                ),
            ),
        ),
    })
  },
})

const jumpEvents = UiSchema.TaggedEnum({
  Jump: { page: Schema.Number },
})

const quickJumperMessage = UiSchema.TaggedEnum({
  Input: { value: Schema.String },
  Commit: {},
})

const QuickJumper = Html.component({
  name: 'PaginationQuickJumper',
  props: Schema.Struct({
    current: Schema.Number,
    pageCount: Schema.Number,
    disabled: Schema.Boolean,
    size: SizeSchema,
    hasGoButton: Schema.Boolean,
    goButtonText: Schema.optional(Schema.String),
  }),
  model: Schema.Struct({ draft: Schema.String }),
  message: quickJumperMessage,
  events: jumpEvents,
}).make({
  init: () => ({ draft: '' }),
  update: {
    Input: ($, { value }) => $.evolve({ draft: value }),
    Commit: ($) => {
      if ($.props.disabled) return $.evolve({ draft: '' })
      const trimmed = $.model.draft.trim()
      const page = Number(trimmed)
      const cleared = $.evolve({ draft: '' })
      if (trimmed === '' || !Number.isInteger(page)) return cleared
      const next = clampPage(page, $.props.pageCount)
      return next !== $.props.current ? cleared.emit(jumpEvents.Jump({ page: next })) : cleared
    },
  },
  view: (h, { draft }) => {
    const { disabled, size, hasGoButton, goButtonText } = h.props
    return h.span.class(classes.jumper).children(
      'Go to',
      h.span
        .class(classes.inputRoot[size])
        .attrs({ 'data-size': size, 'data-disabled': flag(disabled) })
        .children(
          KitInput(h, {
            props: { value: draft, disabled },
            onUpdate: ({ value }) => quickJumperMessage.Input({ value }),
          })
            .class(classes.inputControl)
            .attrs({ 'aria-label': 'Go to page', inputmode: 'numeric' })
            .on('blur', () => (hasGoButton || disabled ? undefined : quickJumperMessage.Commit()))
            .on('keyup', (e) => (!e.composing && e.key === 'Enter' ? quickJumperMessage.Commit() : undefined)),
        ),
      hasGoButton
        ? KitButton(h, {
            props: { disabled },
            onPress: quickJumperMessage.Commit(),
          })
            .class(classes.go[size])
            .children(goButtonText ?? 'Go')
        : 'Page',
    )
  },
})

const simpleInputMessage = UiSchema.TaggedEnum({
  Input: { value: Schema.String },
  Commit: {},
  Reset: {},
})

const SimplePagerInput = Html.component({
  name: 'PaginationSimpleInput',
  props: Schema.Struct({
    current: Schema.Number,
    pageCount: Schema.Number,
    disabled: Schema.Boolean,
    size: SizeSchema,
  }),
  model: Schema.Struct({ draft: Schema.NullOr(Schema.String) }),
  message: simpleInputMessage,
  events: jumpEvents,
}).make({
  init: () => ({ draft: null }),
  onPropsChange: (next, prev) =>
    next.current !== prev.current || next.pageCount !== prev.pageCount
      ? simpleInputMessage.Reset()
      : undefined,
  update: {
    Input: ($, { value }) => $.evolve({ draft: value }),
    Reset: ($) => ($.model.draft === null ? $.model : $.evolve({ draft: null })),
    Commit: ($) => {
      if ($.model.draft === null || $.props.disabled) return $.evolve({ draft: null })
      const trimmed = $.model.draft.trim()
      const page = Number(trimmed)
      const cleared = $.evolve({ draft: null })
      if (trimmed === '' || !Number.isInteger(page)) return cleared
      const next = clampPage(page, $.props.pageCount)
      return next !== $.props.current ? cleared.emit(jumpEvents.Jump({ page: next })) : cleared
    },
  },
  view: (h, { draft }) => {
    const { current, disabled, size } = h.props
    return h.span
      .class(classes.inputRoot[size])
      .attrs({ 'data-size': size, 'data-disabled': flag(disabled) })
      .children(
        KitInput(h, {
          props: { value: draft ?? String(current), disabled },
          onUpdate: ({ value }) => simpleInputMessage.Input({ value }),
        })
          .class(classes.inputControl)
          .attrs({ 'aria-label': 'Current page', inputmode: 'numeric' })
          .on('blur', simpleInputMessage.Commit())
          .on('keyup', (e) => (!e.composing && e.key === 'Enter' ? simpleInputMessage.Commit() : undefined)),
      )
  },
})

/**
 * Lobe 6.31 `Pagination` on Effect UI Kit `Button`, `Select`, and `Input`.
 * Controlled by the parent via `current`, `pageSize`, and `total`; page and page-size changes
 * report `(nextPage, nextPageSize)` through `onChange` (or `onPageSizeChange` for size changes),
 * clamping `nextPage` into `[1, pageCount]`. Pass a distinct `key` when drawing multiple pagers
 * in the same view.
 */
export function Pagination<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly total: number
    readonly current?: number
    readonly pageSize?: number
    /** Called when the page changes, and also on page-size changes when `onPageSizeChange` is omitted. */
    readonly onChange?: (page: number, pageSize: number) => NoInfer<Msg>
    /** Optional dedicated message for page-size changes; falls back to `onChange`. */
    readonly onPageSizeChange?: (current: number, size: number) => NoInfer<Msg>
    /** @default [10, 20, 50, 100] */
    readonly pageSizeOptions?: ReadonlyArray<number | string>
    readonly size?: PaginationSize
    readonly align?: PaginationAlign
    readonly disabled?: boolean
    readonly hideOnSinglePage?: boolean
    /** Shrinks to `small` on viewports `< 576px` when `size` is not explicitly set. */
    readonly responsive?: boolean
    /** Shows one page on each side of the current page instead of two, with a 3-page jump step. */
    readonly showLessItems?: boolean
    readonly showQuickJumper?: boolean | { readonly goButton?: boolean | string }
    /** Defaults to `true` when `total > totalBoundaryShowSizeChanger`. */
    readonly showSizeChanger?:
      | boolean
      | {
          readonly disabled?: boolean
          readonly label?: string
          readonly className?: string
        }
    /** `total` above which `showSizeChanger` defaults to on. @default 50 */
    readonly totalBoundaryShowSizeChanger?: number
    /** Native `title` tooltips on items. @default true */
    readonly showTitle?: boolean
    readonly showTotal?: (total: number, range: readonly [number, number]) => View.Input<Msg>
    readonly simple?: boolean | { readonly readOnly?: boolean }
    readonly itemRender?: (
      page: number,
      type: PaginationItemType,
      element: View.Input<Msg>,
    ) => View.Input<Msg>
    /** Accessible name of the `<nav>`; defaults to `"Pagination"`. */
    readonly label?: string
    readonly className?: string
    /** Distinguishes multiple Pagination instances rendered in one view. */
    readonly key?: string
  },
): View.Input<Msg> {
  const safeTotal = Math.max(0, options.total)
  const safePageSize = options.pageSize !== undefined && options.pageSize > 0 ? options.pageSize : 10
  const pageCount = getPageCount(safeTotal, safePageSize)
  if (options.hideOnSinglePage && pageCount <= 1) return null

  const displayCurrent = clampPage(options.current ?? 1, pageCount)
  const disabled = options.disabled === true
  const size: PaginationSize = options.size ?? 'middle'
  const responsive = options.responsive === true && options.size === undefined
  const showTitle = options.showTitle !== false
  const showLessItems = options.showLessItems === true
  const jumpStep = showLessItems ? 3 : 5
  const pageSizeOptions = options.pageSizeOptions ?? [10, 20, 50, 100]
  const boundary = options.totalBoundaryShowSizeChanger ?? 50
  const mergedShowSizeChanger =
    options.showSizeChanger !== undefined ? Boolean(options.showSizeChanger) : safeTotal > boundary
  const sizeChangerConfig =
    typeof options.showSizeChanger === 'object' ? options.showSizeChanger : undefined
  const simpleConfig = options.simple ? (typeof options.simple === 'object' ? options.simple : {}) : null
  const jumperConfig = options.showQuickJumper
    ? typeof options.showQuickJumper === 'object'
      ? options.showQuickJumper
      : {}
    : null

  const title = (text: string) => (showTitle ? text : undefined)
  const iconSize = size === 'small' ? 14 : 16
  const render = (page: number, type: PaginationItemType, element: View.Input<Msg>): View.Input<Msg> =>
    options.itemRender ? options.itemRender(page, type, element) : element
  const goTo = (page: number) => options.onChange?.(clampPage(page, pageCount), safePageSize)

  const prevPage = Math.max(1, displayCurrent - 1)
  const nextPage = Math.min(pageCount, displayCurrent + 1)

  const prevButton = KitButton(h, {
    props: { disabled: disabled || displayCurrent <= 1 },
    onPress: goTo(prevPage),
  })
    .class(classes.prev[size])
    .attrs({
      'aria-label': 'Previous page',
      title: title('Previous Page'),
    })
    .children(render(prevPage, 'prev', Icon(h, { icon: chevronLeft, size: iconSize })))

  const nextButton = KitButton(h, {
    props: { disabled: disabled || displayCurrent >= pageCount },
    onPress: goTo(nextPage),
  })
    .class(classes.next[size])
    .attrs({
      'aria-label': 'Next page',
      title: title('Next Page'),
    })
    .children(render(nextPage, 'next', Icon(h, { icon: chevronRight, size: iconSize })))

  const rangeStart = safeTotal === 0 ? 0 : (displayCurrent - 1) * safePageSize + 1
  const rangeEnd = Math.min(displayCurrent * safePageSize, safeTotal)
  const items = getPaginationItems(displayCurrent, pageCount, showLessItems ? 1 : 2)
  const keyPrefix = options.key ? `${options.key}-` : ''

  const sizeOptions = pageSizeOptions.map((option) => ({
    label: `${option} / page`,
    value: String(option),
  }))

  const handleSizePicked = ({ value }: { readonly value: string }) => {
    const nextSize = Number(value)
    if (!Number.isFinite(nextSize) || nextSize <= 0) return undefined
    const nextPageCount = getPageCount(safeTotal, nextSize)
    const nextCurrent = clampPage(displayCurrent, nextPageCount)
    return (options.onPageSizeChange ?? options.onChange)?.(nextCurrent, nextSize)
  }

  return h.nav
    .class(Html.classNames(classes.root, options.align && classes.align[options.align], options.className))
    .attrs({
      role: 'navigation',
      'aria-label': options.label ?? 'Pagination',
      'data-disabled': flag(disabled),
      'data-simple': flag(Boolean(simpleConfig)),
      'data-size': size,
      'data-responsive': flag(responsive),
    })
    .children(
      options.showTotal
        ? h.span.class(classes.total).children(options.showTotal(safeTotal, [rangeStart, rangeEnd]))
        : null,
      ...(simpleConfig
        ? [
            prevButton,
            h.span
              .class(classes.simplePager)
              .attrs({ title: title(`${displayCurrent}/${pageCount}`) })
              .children(
                simpleConfig.readOnly
                  ? String(displayCurrent)
                  : SimplePagerInput(h, {
                      key: `${keyPrefix}pagination-simple`,
                      props: {
                        current: displayCurrent,
                        pageCount,
                        disabled,
                        size,
                      },
                      onEmit: {
                        Jump: ({ page }) => goTo(page),
                      },
                    }),
                h.span.class(classes.simpleSlash).children('/'),
                String(pageCount),
              ),
            nextButton,
          ]
        : [
            prevButton,
            ...items.map((item) => {
              if (typeof item === 'number') {
                return KitButton(h, {
                  props: { disabled },
                  onPress: goTo(item),
                })
                  .key(String(item))
                  .class(classes.item[size])
                  .attrs({
                    'aria-current': item === displayCurrent ? 'page' : undefined,
                    title: title(String(item)),
                  })
                  .children(render(item, 'page', String(item)))
              }
              const isPrev = item === 'ellipsis-prev'
              const target = isPrev
                ? Math.max(1, displayCurrent - jumpStep)
                : Math.min(pageCount, displayCurrent + jumpStep)
              return KitButton(h, {
                props: { disabled },
                onPress: goTo(target),
              })
                .key(item)
                .class(classes.jump[size])
                .attrs({
                  'data-pagination-jump': isPrev ? 'prev' : 'next',
                  'aria-label': isPrev ? `Previous ${jumpStep} pages` : `Next ${jumpStep} pages`,
                  title: title(isPrev ? `Previous ${jumpStep} Pages` : `Next ${jumpStep} Pages`),
                })
                .children(
                  render(
                    target,
                    isPrev ? 'jump-prev' : 'jump-next',
                    [
                      h.span.class(classes.ellipsisDots).attr('aria-hidden', 'true').children('•••'),
                      Icon(h, {
                        icon: isPrev ? chevronsLeft : chevronsRight,
                        size: 14,
                        className: classes.ellipsisIcon,
                      }),
                    ],
                  ),
                )
            }),
            nextButton,
          ]),
      !simpleConfig && mergedShowSizeChanger
        ? SizeChanger(h, {
            key: `${keyPrefix}pagination-size`,
            props: {
              value: String(safePageSize),
              items: sizeOptions,
              disabled: disabled || sizeChangerConfig?.disabled === true,
              size,
              label: sizeChangerConfig?.label ?? 'Page size',
              className: sizeChangerConfig?.className,
            },
            onEmit: {
              Picked: handleSizePicked,
            },
          })
        : null,
      !simpleConfig && jumperConfig
        ? QuickJumper(h, {
            key: `${keyPrefix}pagination-jumper`,
            props: {
              current: displayCurrent,
              pageCount,
              disabled,
              size,
              hasGoButton: Boolean(jumperConfig.goButton),
              goButtonText: typeof jumperConfig.goButton === 'string' ? jumperConfig.goButton : undefined,
            },
            onEmit: {
              Jump: ({ page }) => goTo(page),
            },
          })
        : null,
    )
}
