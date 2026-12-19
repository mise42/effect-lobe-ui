import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'
import { Effect, Layer, Schema } from 'effect'
import { BrowserHost, Html } from 'effect/ui/html'
import { DownloadButton } from 'effect-lobe-ui'

const native = new URLSearchParams(location.search).has('native')
if (native) {
  document.body.classList.add('native')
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

const blobUrl = URL.createObjectURL(new Blob(['Hello, Effect!'], { type: 'text/plain' }))
const samples = {
  SVG: {
    blobUrl:
      'data:image/svg+xml,' +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><circle cx="16" cy="16" r="14" fill="blue"/></svg>',
      ),
  },
  Text: { blobUrl, fileName: 'hello.v2.md', fileType: 'txt', size: 'large', title: '下载文本' },
  Disabled: { blobUrl, disabled: true, size: 'small', title: '已禁用' },
  Missing: { title: '暂无文件' },
} as const

for (const [name, props] of Object.entries(samples)) {
  const row = document.createElement('section')
  row.innerHTML = `<h2>${name}</h2><div class="reference"></div><div class="effect"></div>`
  document.querySelector('#matrix')!.append(row)
  const Demo = Html.component({ name, model: Schema.Struct({}), message: Schema.Never }).make({
    init: () => ({}),
    update: () => ({}),
    view: (h) => DownloadButton(h, props),
  })
  Effect.runFork(Layer.launch(BrowserHost.mount(Demo, {}, row.querySelector('.effect')!)))
  if (!native) import('./reference').then(({ render }) => render(row.querySelector('.reference')!, props))
}
