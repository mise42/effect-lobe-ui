import { Effect, Layer, Schema } from 'effect'
import { BrowserHost, Html } from 'effect/ui/html'
import { Result } from 'effect-lobe-ui'
import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'

const native = new URLSearchParams(location.search).has('native')
document.body.classList.toggle('native', native)
if (native) {
  document.querySelector('h1')!.textContent = 'Effect UI'
  const link = document.querySelector('footer a')!
  link.setAttribute('href', '?')
  link.textContent = 'Compare both ↗'
}
const theme = document.querySelector<HTMLButtonElement>('#theme')!
theme.onclick = () => {
  const dark = document.documentElement.dataset.theme !== 'dark'
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  theme.setAttribute('aria-pressed', String(dark))
  theme.textContent = dark ? 'Light' : 'Dark'
}
const rows = [
  { title: '已准备就绪', subTitle: '可以开始下一步。' },
  { status: 'success', title: '已完成' },
  { status: 'warning', title: '请检查输入' },
  { status: 'error', title: '未完成' },
  { title: '收藏夹', custom: true },
] as const
for (const rowData of rows) {
  const { custom, ...sample } = { custom: false, ...rowData }
  const name = 'status' in sample ? sample.status : custom ? 'custom' : 'info'
  const row = document.createElement('section')
  row.id = name
  row.innerHTML = `<h2>${name}</h2><div class="reference"></div><div class="effect"></div>`
  document.querySelector('#matrix')!.append(row)
  const Demo = Html.component({ name, model: Schema.Struct({}), message: Schema.Never }).make({
    init: () => ({}),
    update: () => ({}),
    view: (h) =>
      Result(h, {
        ...sample,
        icon: custom ? h.span.style({ fontSize: '32px' }).children('★') : undefined,
        extra: custom ? h.a.attr('href', '#info').children('返回顶部') : undefined,
        children: custom ? h.small.children('共 3 项') : undefined,
      }),
  })
  Effect.runFork(Layer.launch(BrowserHost.mount(Demo, {}, row.querySelector('.effect')!)))
  if (!native)
    import('./reference').then(({ render }) => render(row.querySelector('.reference')!, sample, custom))
}
