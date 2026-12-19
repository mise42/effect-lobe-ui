import { Effect, Fiber, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { Alert, Tag } from 'effect-lobe-ui'

// Same samples as ./feedback-alerts-reference.tsx, rendered by the native Effect components.
export const TagDemo = Html.component({
  name: 'TagDemo',
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: () => ({}),
  view: (h) =>
    h.div.attr('style', 'display: flex; flex-wrap: wrap; align-items: center; gap: 8px').children(
      Tag(h, { label: '默认' }),
      Tag(h, { label: '未保存', size: 'small', color: 'warning' }),
      Tag(h, { label: '上传失败', size: 'small', color: 'error', title: '文件过大' }),
      Tag(h, { label: '已完成', color: 'success' }),
      Tag(h, { label: '正在同步 · 2 项', size: 'small', color: 'processing' }),
      Tag(h, { label: '已收藏', variant: 'outlined' }),
      Tag(h, {
        label: ['编号 ', h.span.style({ fontFamily: 'monospace', fontWeight: 'bold' }).children('A-12')],
      }),
    ),
})

const AlertMessage = UiSchema.TaggedEnum({ Reload: {}, Close: {}, AfterClose: {} })

export const AlertDemo = Html.component({
  name: 'AlertDemo',
  model: Schema.Struct({ reloads: Schema.Number, log: Schema.String }),
  message: AlertMessage,
}).make({
  init: () => ({ reloads: 0, log: '' }),
  update: {
    Reload: ($) => $.evolve({ reloads: $.model.reloads + 1 }),
    Close: ($) => $.evolve({ log: $.model.log + 'close' }),
    AfterClose: ($) => $.evolve({ log: $.model.log + ' after' }),
  },
  view: (h, { reloads, log }) =>
    h.div.attr('style', 'display: flex; flex-direction: column; gap: 12px; width: 100%').children(
      Alert(h, {
        type: 'error',
        showIcon: true,
        title: '图片加载失败',
        description: '请检查网络后重试。',
      }),
      Alert(h, { type: 'warning', title: '尚有更改未保存' }),
      Alert(h, {
        type: 'info',
        showIcon: true,
        title: '页面已更新，刷新后显示最新内容',
        action: { label: '刷新页面', onPress: AlertMessage.Reload() },
      }),
      Alert(h, {
        banner: true,
        title: '可以添加新项目',
        icon: [
          ['path', { d: 'M5 12h14' }],
          ['path', { d: 'M12 5v14' }],
        ],
        closable: true,
        onClose: AlertMessage.Close(),
        afterClose: AlertMessage.AfterClose(),
      }),
      Alert(h, {
        type: 'success',
        title: '同步已完成',
        showIcon: false,
        closable: { disabled: true, 'aria-label': '关闭提示', closeIcon: h.span.children('×') },
      }),
      (log !== '' || reloads > 0) && h.output.children(`${reloads} ${log}`),
    ),
})

export function mount() {
  const slot = (name: string) => document.querySelector(`#${name} .effect`)!
  const fiber = Effect.runFork(
    Layer.launch(
      Layer.mergeAll(
        BrowserHost.mount(TagDemo, {}, slot('Tag')),
        BrowserHost.mount(AlertDemo, {}, slot('Alert')),
      ),
    ),
  )
  if (import.meta.hot) {
    import.meta.hot.accept((next) => next?.mount())
    import.meta.hot.dispose(() => Effect.runPromise(Fiber.interrupt(fiber)))
  }
}
