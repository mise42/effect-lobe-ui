import { Effect, Fiber, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { Button, SearchBar } from 'effect-lobe-ui'
import type { RowName } from './search-bar'

const BasicMessage = UiSchema.TaggedEnum({
  Changed: { value: Schema.String },
  Searched: { value: Schema.String },
  Cleared: {},
})

const BasicDemo = Html.component({
  name: 'SearchBarBasicDemo',
  model: Schema.Struct({
    input: Schema.String,
    searched: Schema.String,
    searchCount: Schema.Number,
    clearCount: Schema.Number,
  }),
  message: BasicMessage,
}).make({
  init: () => ({ input: '', searched: '', searchCount: 0, clearCount: 0 }),
  update: {
    Changed: ($, { value }) => $.evolve({ input: value }),
    Searched: ($, { value }) => $.evolve({ searched: value, searchCount: $.model.searchCount + 1 }),
    Cleared: ($) => $.evolve({ clearCount: $.model.clearCount + 1 }),
  },
  view: (h, model) =>
    h.div.class('demo-search-stack').children(
      SearchBar(h, {
        props: {
          enableShortKey: true,
          shortKey: 'mod+k',
          placeholder: '搜索组件或文档...',
        },
        onEmit: {
          InputChanged: ({ value }) => BasicMessage.Changed({ value }),
          Searched: ({ value }) => BasicMessage.Searched({ value }),
          Cleared: () => BasicMessage.Cleared(),
        },
      }),
      h.output
        .class('demo-search-out')
        .children(
          `输入：${model.input || '（空）'} · 搜索：${model.searched || '（空）'}（${model.searchCount} 次） · 清空：${model.clearCount} 次`,
        ),
    ),
})

const VariantsDemo = Html.component({
  name: 'SearchBarVariantsDemo',
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    h.div.class('demo-search-stack').children(
      SearchBar(h, {
        key: 'small-filled',
        props: {
          size: 'small',
          variant: 'filled',
          placeholder: '小号填充搜索',
        },
      }),
      SearchBar(h, {
        key: 'middle-outlined',
        props: {
          size: 'middle',
          variant: 'outlined',
          defaultValue: '已有关键词',
          placeholder: '默认描边搜索',
        },
      }),
      SearchBar(h, {
        key: 'large-borderless',
        props: {
          size: 'large',
          variant: 'borderless',
          placeholder: '大号无边框搜索',
        },
      }),
    ),
})

const LoadingMessage = UiSchema.TaggedEnum({
  Changed: { value: Schema.String },
  Searched: { value: Schema.String },
  Cleared: {},
  ToggleLoading: {},
  FillPreset: {},
  ResetValue: {},
})

const LoadingDemo = Html.component({
  name: 'SearchBarLoadingDemo',
  model: Schema.Struct({
    value: Schema.String,
    loading: Schema.Boolean,
    searched: Schema.String,
    searchCount: Schema.Number,
    clearCount: Schema.Number,
  }),
  message: LoadingMessage,
}).make({
  init: () => ({ value: '', loading: false, searched: '', searchCount: 0, clearCount: 0 }),
  update: {
    Changed: ($, { value }) => $.evolve({ value }),
    Searched: ($, { value }) => $.evolve({ searched: value, searchCount: $.model.searchCount + 1 }),
    Cleared: ($) => $.evolve({ clearCount: $.model.clearCount + 1 }),
    ToggleLoading: ($) => $.evolve({ loading: !$.model.loading }),
    FillPreset: ($) => $.evolve({ value: '样式令牌' }),
    ResetValue: ($) => $.evolve({ value: '' }),
  },
  view: (h, model) =>
    h.div.class('demo-search-stack').children(
      SearchBar(h, {
        props: {
          value: model.value,
          loading: model.loading,
          placeholder: '受控搜索框',
        },
        onEmit: {
          InputChanged: ({ value }) => LoadingMessage.Changed({ value }),
          Searched: ({ value }) => LoadingMessage.Searched({ value }),
          Cleared: () => LoadingMessage.Cleared(),
        },
      }),
      h.div.class('demo-search-actions').children(
        Button(h, {
          label: model.loading ? '停止加载' : '切换加载',
          onPress: LoadingMessage.ToggleLoading(),
        }),
        Button(h, {
          label: '填入示例',
          onPress: LoadingMessage.FillPreset(),
        }),
        Button(h, {
          label: '外部清空',
          onPress: LoadingMessage.ResetValue(),
        }),
      ),
      h.output
        .class('demo-search-out')
        .children(
          `状态：${model.loading ? '加载中' : '空闲'} · 当前值：${model.value || '（空）'} · 搜索：${model.searched || '（空）'}（${model.searchCount} 次） · 清空：${model.clearCount} 次`,
        ),
    ),
})

export function mount() {
  const slot = (name: RowName) => document.querySelector(`#${name} .effect`)!
  const demos = Layer.mergeAll(
    BrowserHost.mount(BasicDemo, {}, slot('Basic')),
    BrowserHost.mount(VariantsDemo, {}, slot('Variants')),
    BrowserHost.mount(LoadingDemo, {}, slot('Loading')),
  )
  const fiber = Effect.runFork(Layer.launch(demos))
  if (import.meta.hot) {
    import.meta.hot.accept((next) => next?.mount())
    import.meta.hot.dispose(() => Effect.runPromise(Fiber.interrupt(fiber)))
  }
}
