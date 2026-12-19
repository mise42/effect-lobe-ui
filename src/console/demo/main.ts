import 'effect-lobe-ui/style.css'
import { mount } from './native'

const params = new URLSearchParams(location.search)
for (const [id, key, yes, no] of [
  ['scene', 'auth', 'Console', 'Auth'],
  ['state', 'loading', 'Ready', 'Loading'],
  ['compare', 'native', 'Compare', 'Native'],
]) {
  const anchor = document.querySelector<HTMLAnchorElement>('#' + id)!
  const query = new URLSearchParams(params)
  anchor.textContent = query.has(key) ? yes : no
  if (query.has(key)) query.delete(key)
  else query.set(key, '')
  anchor.href = '?' + query
}
if (params.has('native')) {
  document.querySelector('#reference')!.remove()
  document.querySelector('#lab strong')!.textContent = 'Effect UI'
} else import('./reference').then((m) => m.render())
mount()
