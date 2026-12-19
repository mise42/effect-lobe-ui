import 'effect-lobe-ui/style.css'
import './lab.css'

const nativeOnly = new URLSearchParams(location.search).has('native')
document.body.classList.toggle('native', nativeOnly)
if (nativeOnly) {
  document.querySelector('h1')!.textContent = 'Effect UI'
  document.querySelector('p')!.textContent = 'Standalone demo · No React loaded.'
  const link = document.querySelector('footer a')!
  link.setAttribute('href', '?')
  link.textContent = 'Compare both ↗'
}
const theme = document.querySelector<HTMLButtonElement>('#theme')!
theme.onclick = () => {
  const dark = document.documentElement.dataset.theme !== 'dark'
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  theme.setAttribute('aria-pressed', String(dark))
  theme.querySelector('span')!.textContent = dark ? 'Light' : 'Dark'
}

const query = new URLSearchParams(location.search)
if (query.has('lab')) {
  document.documentElement.lang = 'zh-CN'
  document.querySelector('#matrix')!.replaceChildren()
  document.querySelector('h1')!.textContent = '组件实验室'
  document.querySelector('p')!.textContent = '异步请求为本地模拟。虚拟表包含 10,000 条合成记录。'
  import('./experiments')
} else {
  const names = ['Button', 'Input', 'Select', 'DatePicker', 'Modal', 'DropdownMenu', 'Form', 'Table'] as const
  for (const [i, name] of names.entries()) {
    const row = document.createElement('section')
    row.id = name
    row.innerHTML = `<h2><small>0${i + 1}</small>${name}</h2>
    <div class="reference"></div><div class="effect"></div>`
    document.querySelector('#matrix')!.append(row)
  }
  if (!nativeOnly) import('./reference').then(({ render }) => render(names))
  import('./native')
}
