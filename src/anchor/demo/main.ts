import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'
import { Effect, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { Anchor } from 'effect-lobe-ui'

const params = new URLSearchParams(location.search)
const controlled = params.has('controlled')
const useWindow = params.has('window')
document.body.classList.toggle('window', useWindow)
const theme = document.querySelector('button')!
theme.onclick = () => {
  const dark = document.documentElement.dataset.theme !== 'dark'
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  theme.setAttribute('aria-pressed', String(dark))
  theme.textContent = dark ? 'Light' : 'Dark'
}

function sample(side: string) {
  const host = document.querySelector(`.${side}`)!
  host.innerHTML = `<div class="sample"><div class="toc"></div><div class="reader" id="${side}"></div></div>`
  const reader = host.querySelector('.reader')!
  const items = ['概览', '基本用法', '键盘操作', '参考', '草稿'].map((title, i) => {
    const id = `${side}-${title}`
    const text = [
      '在长文中定位章节。',
      '点击目录跳转到标题。',
      '用 Shift + Tab 返回。',
      '查看所有选项。',
      '暂不开放。',
    ][i]
    reader.insertAdjacentHTML('beforeend', `<article id="${id}"><b>${title}</b>${text}</article>`)
    return { key: title, title, href: '#' + encodeURIComponent(id), preventDefault: i === 4 }
  })
  return {
    host: host.querySelector('.toc')!,
    items: [{ ...items[0], children: items.slice(1, 3) }, ...items.slice(3)],
  }
}

if (params.has('native')) {
  document.body.classList.add('native')
  document.querySelector('footer a')!.remove()
} else {
  const { host, items } = sample('reference')
  import('./reference').then(({ render }) => render(host, items, useWindow, controlled))
}
const { host, items } = sample('effect')
const Message = UiSchema.TaggedEnum({
  Changed: { key: Schema.NullOr(Schema.String) },
  Clicked: { key: Schema.String },
})
const Demo = Html.component({
  name: 'AnchorDemo',
  message: Message,
  model: Schema.Struct({ active: Schema.NullOr(Schema.String), clicked: Schema.String }),
}).make({
  init: () => ({ active: null, clicked: '无' }),
  update: {
    Changed: ($, { key }) => $.evolve({ active: key }),
    Clicked: ($, { key }) => $.evolve({ clicked: key }),
  },
  view: (h, m) =>
    h.div.children(
      Anchor(h, {
        items,
        label: '目录',
        offset: 16,
        containerId: useWindow ? undefined : 'effect',
        activeKey: controlled ? m.active : undefined,
        onChange: (key) => Message.Changed({ key }),
        onClick: ({ key }) => Message.Clicked({ key }),
      }),
      h.output.children(`当前：${m.active ?? '无'} · 点击：${m.clicked}`),
    ),
})
Effect.runFork(Layer.launch(BrowserHost.mount(Demo, {}, host)))
