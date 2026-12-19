import { Schema, Stream } from 'effect'
import { Mount, UiSchema, type View } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { Dialog, VirtualList } from 'effect/ui/kit'
import { Column, TableState } from 'effect-table'
import { DataTable, type DataTableParts } from 'effect-table/effect-ui'
import { Button } from '../controls/index'

const ModalMessage = UiSchema.TaggedEnum({ Open: {}, Cancel: {}, Confirm: {} })
const ModalEvents = UiSchema.TaggedEnum({ Cancelled: {}, Confirmed: {} })

const BasicModal = Html.component({
  name: 'Modal',
  props: Schema.Struct({
    trigger: Schema.optional(Schema.String),
    title: Schema.String,
    description: Schema.String,
    cancelText: Schema.optional(Schema.String),
    confirmText: Schema.String,
  }),
  model: Schema.Struct({ open: Schema.Boolean }),
  message: ModalMessage,
  events: ModalEvents,
}).make({
  init: () => ({ open: false }),
  update: {
    Open: ($) => $.evolve({ open: true }),
    Cancel: ($) => $.evolve({ open: false }).emit(ModalEvents.Cancelled()),
    Confirm: ($) => $.evolve({ open: false }).emit(ModalEvents.Confirmed()),
  },
  view: (h, model) =>
    renderModal(h, {
      open: model.open,
      trigger: h.props.trigger ?? 'Open dialog',
      onOpen: ModalMessage.Open(),
      onClose: ModalMessage.Cancel(),
      title: h.props.title,
      content: h.props.description,
      cancelText: h.props.cancelText,
      okText: h.props.confirmText,
      onOk: ModalMessage.Confirm(),
    }),
})

type ModalButtonProps<Msg> = Pick<
  Parameters<typeof Button<Msg>>[1],
  'variant' | 'danger' | 'disabled' | 'loading' | 'icon' | 'iconPosition' | 'block'
>

/** Controlled Modal. Pass native children for rich content or a string for a short description.
 * The parent handles open/close messages. Supply onOk for confirmation buttons, or a custom footer.
 */
function renderModal<Msg, C extends View.Children<Msg> | string, F extends View.Children<Msg> = []>(
  h: Html.H<Msg>,
  options: {
    readonly key?: string
    readonly open: boolean
    readonly title: string
    readonly trigger?: string
    readonly onOpen?: NoInfer<Msg>
    readonly onClose: NoInfer<Msg>
    readonly content: C
    readonly footer?: F | null | false
    readonly onOk?: NoInfer<Msg>
    readonly confirmLoading?: boolean
    readonly okButtonProps?: ModalButtonProps<Msg>
    readonly cancelButtonProps?: ModalButtonProps<Msg>
    readonly okText?: string
    readonly cancelText?: string
    readonly width?: number | string
    readonly closable?: boolean
    readonly keyboard?: boolean
    readonly maskClosable?: boolean
  },
) {
  const { content, footer, onOk, width } = options
  const confirm = footer === undefined && onOk !== undefined
  const focusCancel = confirm && !options.cancelButtonProps?.disabled
  return Dialog(h, {
    key: options.key,
    props: { open: options.open, disablePointerDismissal: options.maskClosable === false },
    onEmit: {
      RequestedOpen: () => options.onOpen,
      RequestedClose: ({ reason }) =>
        reason === 'escape-key' && options.keyboard === false ? undefined : options.onClose,
      Settled: () => undefined,
    },
    view: (dialog) => {
      const popup = dialog.popup(h.div.class('lobe-modal-popup')).style({
        width: typeof width === 'number' ? `${width}px` : width,
      })
      return h.div(
        options.trigger !== undefined &&
          dialog.trigger(h.button.class('lobe-modal-button')).children(options.trigger),
        dialog.portal(h.div)?.children(
          dialog.backdrop(h.div.class('lobe-modal-backdrop')),
          dialog.viewport(h.div.class('lobe-modal-viewport')).children(
            (focusCancel ? popup : dialog.initialFocus(popup)).children(
              h.header(
                dialog.title(h.h2).children(options.title),
                options.closable !== false &&
                  dialog.close(h.button.class('lobe-modal-close').attr('aria-label', 'Close')).children('×'),
              ),
              typeof content === 'string'
                ? dialog.description(h.p.class('lobe-modal-body')).children(content)
                : h.div.class('lobe-modal-body').children(content),
              confirm
                ? h.footer(
                    Button(h, {
                      ...options.cancelButtonProps,
                      label: options.cancelText ?? 'Cancel',
                      onPress: options.onClose,
                    }).attr('autofocus', focusCancel ? '' : undefined),
                    Button(h, {
                      loading: options.confirmLoading,
                      ...options.okButtonProps,
                      variant: options.okButtonProps?.variant ?? 'primary',
                      label: options.okText ?? 'OK',
                      onPress: onOk,
                    }),
                  )
                : footer && h.footer.children(footer),
            ),
          ),
        ),
      )
    },
  })
}

export const Modal = Object.assign(BasicModal, { render: renderModal })

// Html's pointer payload omits the target. Leave nested controls and link navigation untouched.
const RowClick = Mount.makeStream(
  'Table.RowClick',
  { args: { both: Schema.Boolean } },
  (row: HTMLTableRowElement, _, changes) =>
    changes.pipe(
      Stream.switchMap(({ both }) =>
        Stream.fromEventListener<MouseEvent>(row, 'click').pipe(
          Stream.filter(
            (event) =>
              !event.defaultPrevented &&
              event.target instanceof Element &&
              row.contains(event.target) &&
              !event.target.closest(
                'a, button, input, select, textarea, label, [contenteditable], [role="link"], [role="button"]',
              ),
          ),
          Stream.flatMap(() => (both ? Stream.make('expand', 'click') : Stream.make('click'))),
        ),
      ),
    ),
)

const Layout = Schema.Struct({
  width: Schema.optional(Schema.Union([Schema.Number, Schema.String])),
  minWidth: Schema.optional(Schema.Number),
  align: Schema.optional(Schema.Literals(['left', 'center', 'right', 'start', 'end'])),
  ellipsis: Schema.optional(
    Schema.Union([Schema.Boolean, Schema.Struct({ showTitle: Schema.optional(Schema.Boolean) })]),
  ),
})
const TableLayout = Schema.Literals(['auto', 'fixed'])
const cssWidth = (width?: number | string) => (typeof width === 'number' ? `${width}px` : width)

/** Controlled view for callers that already own an effect-table row model. */
function renderTable<Row, Msg>(
  h: Html.H<Msg>,
  t: DataTableParts<Row, Msg>,
  options: {
    readonly rowKey?: (row: Row, index: number) => string
    readonly rowClassName?: string | ((row: Row, index: number) => string)
    readonly onRow?: (
      row: Row,
      index: number,
    ) => {
      readonly className?: string
      readonly style?: Html.Style
      /** Clicks inside links and form controls belong to those controls. */
      readonly onClick?: NoInfer<Msg>
    }
    readonly renderCell?: (row: Row, rowIndex: number, columnIndex: number) => View.Content<Msg> | string
    readonly tableLayout?: typeof TableLayout.Type
    /** DataTable owns expanded ids. Supply its rowId and persist state in onChange. */
    readonly expandable?: {
      readonly expandedRowRender: (row: Row, index: number) => View.Input<Msg>
      readonly rowExpandable?: (row: Row) => boolean
      readonly expandRowByClick?: boolean
      readonly columnWidth?: number | string
      readonly columnTitle?: string
    }
    readonly virtual?: boolean
    readonly emptyText?: string
    readonly className?: string
  } = {},
) {
  const data = t.visible
  const { expandable } = options
  const columns: ReadonlyArray<Column.Column<Row> & typeof Layout.Type> = t.columns
  const fixed = options.tableLayout
    ? options.tableLayout === 'fixed'
    : options.virtual || columns.some((c) => c.ellipsis)
  const span = String(Math.max(1, columns.length + (expandable ? 1 : 0)))
  const canExpand = (record: Row) => expandable && (expandable.rowExpandable?.(record) ?? true)
  type Tr = ReturnType<typeof h.tr.key>
  const row = (tr: Tr, index: number, toggle: (() => Msg) | undefined) => {
    const record = data[index]
    const { rowClassName, onRow } = options
    const props = onRow?.(record, index)
    const onClick = props?.onClick
    const styled = tr
      .class(
        typeof rowClassName === 'function' ? rowClassName(record, index) : rowClassName,
        props?.className,
        (onClick !== undefined || toggle !== undefined) && 'lobe-display-clickable',
      )
      .style(props?.style ?? {})
    if (onClick === undefined && toggle === undefined) return styled
    return styled.onMount(
      RowClick({ both: toggle !== undefined && onClick !== undefined }).pipe(
        Mount.map((action) => (action === 'expand' || onClick === undefined ? toggle!() : onClick)),
      ),
    )
  }
  const sort = (i: number) => {
    const dir = t.sortOf(t.columns[i].id)
    return dir === undefined ? undefined : dir === 'desc' ? 'descending' : 'ascending'
  }
  const heading = (i: number) => {
    const col = t.columns[i]
    return col.sortable
      ? t.sortButton({ element: h.button, column: col.id }).children(col.header)
      : col.header
  }
  const header = () =>
    h.thead(
      h.tr(
        expandable &&
          h.th
            .attr('scope', 'col')
            .style({ width: cssWidth(expandable.columnWidth ?? 48) })
            .children(expandable.columnTitle),
        ...columns.map((col, i) =>
          h.th
            .attr('scope', 'col')
            .attr('aria-sort', sort(i))
            .class(col.ellipsis && 'lobe-display-ellipsis')
            .attr('title', col.ellipsis ? col.header : undefined)
            .style({
              textAlign: col.align,
              width: cssWidth(Object.hasOwn(t.state.columnSizes, col.id) ? t.sizeOf(col.id) : col.width),
              minWidth: fixed ? undefined : cssWidth(col.minWidth),
            })
            .children(heading(i)),
        ),
      ),
    )
  // A detail is a separate measured tr, but callbacks still address the original data row.
  const items =
    expandable && t.state.expanded.length
      ? data.flatMap((record, index) => {
          const item = { index, detail: false }
          return t.isExpanded(record) && canExpand(record) ? [item, { index, detail: true }] : [item]
        })
      : undefined
  const count = items?.length ?? data.length
  const draw = (position: number, decorate: (tr: Tr) => Tr) => {
    const item = items?.[position]
    const index = item?.index ?? position
    const record = data[index]
    const tr = t.row({ element: h.tr, row: record })
    const key = options.rowKey?.(record, index) ?? tr.elementKey ?? String(index)
    if (item?.detail && expandable) {
      return decorate(h.tr.key(`detail:${key}`).class('lobe-display-detail')).children(
        h.td.attr('colspan', span).children(expandable.expandedRowRender(record, index)),
      )
    }
    const expansion = canExpand(record) ? t.expander(record) : undefined
    const open = expansion?.props.open
    const toggle = expansion && (() => expansion.onEmit.Toggled({ open: !open }))
    return decorate(
      row(tr.key(`row:${key}`), index, expandable?.expandRowByClick ? toggle : undefined),
    ).children(
      expandable &&
        h.td.class('lobe-display-toggle').children(
          toggle &&
            h.button
              .attr('type', 'button')
              .attr('aria-expanded', open ? 'true' : 'false')
              .attr('aria-label', open ? 'Collapse' : 'Expand')
              .on('click', toggle)
              .children(),
        ),
      columns.map((col, c) => {
        const value = options.renderCell?.(record, index, c) ?? String(col.value(record) ?? '')
        const title = col.ellipsis === true || (col.ellipsis && col.ellipsis.showTitle)
        return h.td
          .class(col.ellipsis && 'lobe-display-ellipsis')
          .style({ textAlign: col.align })
          .attr('title', title && typeof value === 'string' ? value : undefined)
          .children(value)
      }),
    )
  }
  const axis = {
    initialCount: 12,
    firstPosition: t.page.from + 1,
    setSize: t.page.rowCount + 1 + count - data.length,
  }
  const table = () =>
    h.table
      .class(Html.classNames('lobe-display-table', !options.virtual && options.className))
      .style({ tableLayout: fixed ? 'fixed' : 'auto' })
  if (!data.length)
    return table().children(
      header(),
      h.tbody(
        h.tr(
          h.td
            .attr('colspan', span)
            .children(h.div.attr('role', 'status').children(options.emptyText ?? 'No data')),
        ),
      ),
    )
  if (options.virtual)
    return VirtualList(h, {
      // Keep the viewport at its index on sort. Kit keys would follow the old first row to the bottom.
      props: { ...t.virtualList({ rowHeight: 38 }).props, ...axis, count, measure: !!expandable },
      view: (v) =>
        v
          .viewport(
            h.div
              .class(Html.classNames('lobe-display-viewport', options.className))
              .attr('aria-label', 'Scrollable records'),
          )
          .children(
            v
              .table(table())
              .children(
                header(),
                v
                  .list(h.tbody)
                  .children(v.items.map((index) => draw(index, (element) => v.item({ element, index })))),
              ),
          ),
    })
  return table().children(header(), h.tbody(Array.from({ length: count }, (_, i) => draw(i, (tr) => tr))))
}

const TableColumn = Schema.Struct({
  ...Layout.fields,
  key: Schema.optional(Schema.String),
  title: Schema.String,
  sortable: Schema.optional(Schema.Boolean),
})

/** A text or number column, also usable in a controlled DataTable. */
function tableColumn<Row extends Readonly<Record<string, string | number>>>(
  column: typeof TableColumn.Type,
): Column.Column<Row> & typeof Layout.Type {
  const { title, key = title, sortable, ...layout } = column
  const size = typeof layout.width === 'number' ? layout.width : undefined
  const model = Column.make<Row>({
    size,
    minSize: layout.minWidth,
    id: key,
    header: title,
    sortable: !!sortable,
    kind: 'string',
    value: (row) => row[key],
    compare: (a, b) => {
      const left = a[key] ?? ''
      const right = b[key] ?? ''
      if (typeof left === 'number') return typeof right === 'number' ? left - right : -1
      return typeof right === 'number' ? 1 : left.localeCompare(right)
    },
  })
  return { ...model, ...layout }
}

const TableMessage = UiSchema.TaggedEnum({ Change: { state: TableState.TableState } })
const BasicTable = Html.component({
  name: 'Table',
  props: Schema.Struct({
    columns: Schema.Array(TableColumn),
    tableLayout: Schema.optional(TableLayout),
    rows: Schema.Array(Schema.Record(Schema.String, Schema.Union([Schema.String, Schema.Number]))),
    rowKey: Schema.optional(Schema.String),
    virtual: Schema.optional(Schema.Boolean),
    emptyText: Schema.optional(Schema.String),
  }),
  model: Schema.Struct({ state: TableState.TableState }),
  message: TableMessage,
}).make({
  init: () => ({ state: TableState.initial }),
  update: { Change: ($, { state }) => $.evolve({ state }) },
  view: (h, { state }) => {
    const { rows, columns, rowKey, virtual } = h.props
    type Row = (typeof rows)[number]
    const rowId = rowKey === undefined ? undefined : (row: Row) => String(row[rowKey])
    return DataTable({
      rows,
      state,
      rowId,
      paginate: false,
      columns: columns.map(tableColumn<Row>),
      onChange: (state) => TableMessage.Change({ state }),
      view: (table) =>
        renderTable(h, table, {
          rowKey: rowId,
          virtual,
          tableLayout: h.props.tableLayout,
          emptyText: h.props.emptyText,
        }),
    })
  },
})

export const Table = Object.assign(BasicTable, { Column: tableColumn, render: renderTable })
