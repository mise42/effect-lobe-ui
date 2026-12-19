import { Effect, Fiber, Layer, Schema } from 'effect'
import { Command, UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { Button, DropdownMenu, Select, Table } from 'effect-lobe-ui'
import { MultiDemo } from './multi'
import { RangeDemo } from './range'
import { AsyncFormDemo } from './async'

const Picker = Select('Palette')
const Menu = DropdownMenu('Choose color')
const message = UiSchema.TaggedEnum({ Refresh: {}, Loaded: {}, Picked: { value: Schema.String } })
const refresh = Command.make('Palette.Refresh', { args: {} }, () =>
  Effect.as(Effect.sleep('700 millis'), message.Loaded()),
)
const Live = Html.component({
  name: 'Palette',
  message,
  model: Schema.Struct({ loading: Schema.Boolean, revision: Schema.Number, value: Schema.String }),
}).make({
  init: () => ({ loading: false, revision: 0, value: 'Blue' }),
  update: {
    Refresh: ($) => $.evolve({ loading: true }).run(refresh.make({})),
    Loaded: ($) => $.evolve({ loading: false, revision: $.model.revision + 1, value: 'Blue' }),
    Picked: ($, { value }) => $.evolve({ value }),
  },
  view: (h, { loading, revision, value }) => {
    const items = ['Blue', revision % 2 ? 'Orange' : 'Green'].map((value) => ({ value, label: value }))
    const onEmit = { Picked: ({ value }: { value: string }) => message.Picked({ value }) }
    return h.div
      .class('live-options')
      .children(
        Button(h, {
          label: 'Refresh',
          icon: h.span.attr('aria-hidden', 'true').children('↻'),
          loading,
          onPress: message.Refresh(),
        }),
        Picker(h, { props: { items, value }, onEmit }),
        Menu(h, { props: { items }, onEmit }),
        h.output(`Revision ${revision}`),
      )
  },
})

function slot(id: string, title: string) {
  const block = document.createElement('div')
  block.className = 'experiment'
  block.innerHTML = `<h2>${title}</h2><div id="${id}"></div>`
  document.querySelector('#matrix')!.append(block)
  return block.lastElementChild!
}
const columns = [{ title: 'Index', sortable: true }, { title: 'Color' }]
const rows = Array.from({ length: 10000 }, (_, Index) => ({ Index, Color: `Hue ${Index % 360}` }))
const fiber = Effect.runFork(
  Layer.launch(
    Layer.mergeAll(
      BrowserHost.mount(Live, {}, slot('live', '动态选项与加载焦点')),
      BrowserHost.mount(MultiDemo, {}, slot('multi', '异步多选 · 输入 jade 测试重试')),
      BrowserHost.mount(RangeDemo, {}, slot('range', '日期范围')),
      BrowserHost.mount(AsyncFormDemo, {}, slot('async', '异步校验与提交')),
      BrowserHost.mount(Table, { columns, rows: [], emptyText: 'No colors' }, slot('empty', '空表格')),
      BrowserHost.mount(Table, { columns, rows, virtual: true, rowKey: 'Index' }, slot('list', '虚拟滚动')),
    ),
  ),
)
if (import.meta.hot) {
  import.meta.hot.accept()
  import.meta.hot.dispose(async () => {
    await Effect.runPromise(Fiber.interrupt(fiber))
    document.querySelector('#matrix')!.replaceChildren()
  })
}
