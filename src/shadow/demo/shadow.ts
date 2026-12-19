import { Effect, Fiber, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { MaskShadow, ScrollShadow } from 'effect-lobe-ui'
import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'

const theme = document.querySelector<HTMLButtonElement>('#theme')!
theme.onclick = () => {
  const dark = document.documentElement.dataset.theme !== 'dark'
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  theme.setAttribute('aria-pressed', String(dark))
}

const Message = UiSchema.TaggedEnum({ Edges: { top: Schema.Boolean, bottom: Schema.Boolean } })
const Demo = Html.component({
  name: 'ShadowDemo',
  model: Schema.Struct({ edges: Schema.String, count: Schema.Number }),
  message: Message,
}).make({
  init: () => ({ edges: '', count: 0 }),
  update: {
    Edges: ($, { top, bottom }) =>
      $.evolve({
        count: $.model.count + 1,
        edges: [top && '上', bottom && '下'].filter(Boolean).join('、') || '无',
      }),
  },
  view(h, model) {
    const items = Array.from({ length: 12 }, (_, i) =>
      h.span.children(`色阶 ${String(i + 1).padStart(2, '0')}`),
    )
    const bands = h.div.class('bands')
    return h.div.attr('id', 'samples').children(
      h.article.children(
        h.h2.children('纵向 · 自动'),
        ScrollShadow(h, {
          height: 138,
          gap: 8,
          onVisibilityChange: ({ top, bottom }) => Message.Edges({ top, bottom }),
        })
          .attrs({ tabindex: '0', role: 'region', 'aria-label': '纵向' })
          .children(items),
        h.output.children(`渐隐：${model.edges} · 变化 ${model.count} 次`),
      ),
      h.article.children(
        h.h2.children('横向 · 隐藏滚动条'),
        ScrollShadow(h, {
          orientation: 'horizontal',
          horizontal: true,
          hideScrollBar: true,
          gap: 8,
          offset: 0,
          size: 24,
        })
          .attrs({ tabindex: '0', role: 'region', 'aria-label': '横向' })
          .children(items),
      ),
      h.article.children(
        h.h2.children('两端 · 始终显示'),
        ScrollShadow(h, { visibility: 'always', isEnabled: false }).children(bands),
      ),
      ...(['bottom', 'top', 'left', 'right'] as const).map((position, i) =>
        h.article.children(
          h.h2.children(`MaskShadow · ${position}`),
          MaskShadow(h, i === 0 ? {} : { position, size: 60 }).children(bands),
        ),
      ),
      h.article.children(
        h.h2.children('关闭渐隐 · never'),
        ScrollShadow(h, { visibility: 'never', height: 84 }).children(items),
      ),
      h.article.children(
        h.h2.children('停用检测 · isEnabled: false'),
        ScrollShadow(h, { isEnabled: false, height: 84 }).children(items),
      ),
    )
  },
})
const fiber = Effect.runFork(Layer.launch(BrowserHost.mount(Demo, {}, document.querySelector('#app')!)))
if (import.meta.hot) {
  import.meta.hot.accept()
  import.meta.hot.dispose(() => Effect.runPromise(Fiber.interrupt(fiber)))
}
