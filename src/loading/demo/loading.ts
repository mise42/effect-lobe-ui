import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'

// Rows of the loading page: each id is a <section> with a Lobe reference cell and an Effect cell.
// Live is native only: Lobe 6.31 has no indeterminate Progress to compare it with.
export const rows = [
  'Spin',
  'LoadingDots',
  'SpinOverlay',
  'Skeleton',
  'SkeletonChart',
  'Progress',
  'ProgressCircle',
  'Empty',
  'Live',
] as const

const nativeOnly = new URLSearchParams(location.search).has('native')
document.body.classList.toggle('native', nativeOnly)
if (nativeOnly) {
  document.querySelector('h1')!.textContent = 'Effect UI'
  document.querySelector('main > p')!.textContent = 'Standalone demo · No React loaded.'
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

for (const [i, name] of rows.entries()) {
  const row = document.createElement('section')
  row.id = name
  row.innerHTML = `<h2><small>0${i + 1}</small>${name}</h2>
    <div class="reference"></div><div class="effect"></div>`
  document.querySelector('#matrix')!.append(row)
}
if (!nativeOnly) import('./loading-reference').then(({ render }) => render())
import('./loading-native').then(({ mount }) => mount())
