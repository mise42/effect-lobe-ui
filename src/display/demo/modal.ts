import { Effect, Fiber, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { Modal, Table } from 'effect-lobe-ui'
import { TableState } from 'effect-table'
import { DataTable } from 'effect-table/effect-ui'
import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'

const Message = UiSchema.TaggedEnum({ Open: {}, Close: {}, Confirm: {}, Cancel: {} })
const Example = Html.component({
  name: 'ModalExample',
  model: Schema.Struct({ open: Schema.Boolean, result: Schema.String }),
  message: Message,
}).make({
  init: () => ({ open: false, result: '' }),
  update: {
    Open: ($) => $.evolve({ open: true, result: '' }),
    Close: ($) => $.evolve({ open: false }),
    Confirm: ($) => $.evolve({ result: '已确认' }),
    Cancel: ($) => $.evolve({ result: '已取消' }),
  },
  view: (h, model) =>
    Modal.render(h, {
      title: '键盘操作',
      trigger: '打开说明',
      open: model.open,
      onOpen: Message.Open(),
      onClose: Message.Close(),
      content: [
        h.article(
          h.header(h.h2('试试焦点恢复')),
          h.p('按 Tab 在弹窗内移动焦点。'),
          h.p('打开确认框后按 Esc，焦点会回到下方按钮。'),
          h.footer(
            Modal(h, {
              props: {
                trigger: '打开确认框',
                title: '继续？',
                description: '确认后返回说明。',
                cancelText: '取消',
                confirmText: '确认',
              },
              onEmit: { Confirmed: () => Message.Confirm(), Cancelled: () => Message.Cancel() },
            }),
            h.output.attr('aria-live', 'polite').children(model.result),
          ),
        ),
      ],
      footer: [h.button.class('lobe-modal-button').on('click', Message.Close()).children('完成')],
    }),
})

const Action = UiSchema.TaggedEnum({ Open: {}, Close: {}, Toggle: {}, Start: {}, Finish: {} })
const Controlled = Html.component({
  name: 'ControlledModal',
  model: Schema.Struct({
    open: Schema.Boolean,
    ready: Schema.Boolean,
    busy: Schema.Boolean,
    count: Schema.Number,
  }),
  message: Action,
}).make({
  init: () => ({ open: false, ready: false, busy: false, count: 0 }),
  update: {
    Open: ($) => $.evolve({ open: true }),
    Close: ($) => $.evolve({ open: false, busy: false, ready: false }),
    Toggle: ($) => $.evolve({ ready: !$.model.ready }),
    Start: ($) => $.evolve({ busy: true, count: $.model.count + 1 }),
    Finish: ($) => $.evolve({ busy: false }),
  },
  view: (h, model) =>
    Modal.render(h, {
      title: '清空列表？',
      trigger: '试用确认按钮',
      open: model.open,
      onOpen: Action.Open(),
      onClose: Action.Close(),
      onOk: Action.Start(),
      confirmLoading: model.busy,
      okText: '清空',
      cancelText: '返回',
      okButtonProps: { danger: true, disabled: !model.ready },
      cancelButtonProps: { variant: 'text' },
      content: [
        h.label(h.input.attr('type', 'checkbox').on('change', Action.Toggle()), '我已了解此操作无法撤销'),
        h.p(h.output(`已提交 ${model.count} 次`)),
        h.button.class('lobe-modal-button').on('click', Action.Finish()).children('模拟加载结束'),
      ],
    }),
})

const RowMessage = UiSchema.TaggedEnum({
  Sort: { state: TableState.TableState },
  Pick: { label: Schema.String },
  Virtual: {},
})
const rows = Array.from({ length: 24 }, (_, i) => ({
  id: 24 - i,
  name: `示例 ${24 - i}`,
  note: i % 3 === 2 ? '暂无说明' : `这是示例 ${24 - i} 的完整说明，展开后可以阅读全部内容。`,
}))
const columns = [
  Table.Column<(typeof rows)[number]>({
    title: '编号',
    key: 'id',
    sortable: true,
    width: 104,
    align: 'right',
  }),
  Table.Column<(typeof rows)[number]>({ title: '名称', key: 'name' }),
  Table.Column<(typeof rows)[number]>({ title: '说明', key: 'note', width: '40%', ellipsis: true }),
]
const Records = Html.component({
  name: 'Records',
  model: Schema.Struct({ state: TableState.TableState, selected: Schema.String, virtual: Schema.Boolean }),
  message: RowMessage,
}).make({
  init: () => ({ state: TableState.initial, selected: '', virtual: false }),
  update: {
    Sort: ($, { state }) => $.evolve({ state }),
    Pick: ($, { label }) => $.evolve({ selected: label }),
    Virtual: ($) => $.evolve({ virtual: !$.model.virtual }),
  },
  view: (h, model) =>
    h.div(
      h.label(h.input.attr('type', 'checkbox').on('change', RowMessage.Virtual()), '虚拟滚动'),
      h.p(h.output(model.selected || '尚未选择')),
      DataTable({
        rows,
        rowId: (record) => String(record.id),
        columns,
        state: model.state,
        paginate: false,
        onChange: (state): typeof RowMessage.Type => RowMessage.Sort({ state }),
        view: (table) =>
          Table.render(h, table, {
            virtual: model.virtual,
            expandable: {
              expandRowByClick: true,
              rowExpandable: (record) => record.id % 3 !== 1,
              expandedRowRender: (record) => h.div(h.strong(record.name), h.p(record.note)),
            },
            rowClassName: (_, index) => (index % 2 ? 'odd' : 'even'),
            onRow: (record, index) => ({
              className: 'record',
              style: { fontWeight: index === 0 ? '600' : '400' },
              onClick: RowMessage.Pick({ label: `第 ${index + 1} 行：${record.name}` }),
            }),
            renderCell: (record, _, column) =>
              column === 1
                ? h.a.attr('href', '#rows').children(h.span(record.name))
                : column === 0
                  ? String(record.id)
                  : record.note,
          }),
      }),
    ),
})

document.querySelector<HTMLButtonElement>('#theme')!.onclick = () => {
  const root = document.documentElement
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
}
const fiber = Effect.runFork(
  Layer.launch(
    Layer.mergeAll(
      BrowserHost.mount(Example, {}, document.querySelector('#example')!),
      BrowserHost.mount(Controlled, {}, document.querySelector('#controlled')!),
      BrowserHost.mount(Records, {}, document.querySelector('#records')!),
    ),
  ),
)
if (import.meta.hot) {
  import.meta.hot.accept()
  import.meta.hot.dispose(() => Effect.runPromise(Fiber.interrupt(fiber)))
}
