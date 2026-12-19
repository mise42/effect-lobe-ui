import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'
import { mount } from './native'

const sample = `### 徒步笔记

从 **北坡** 出发，查看 [路线](https://example.org/route "地图") 和 \`GPX\` 文件。

> 注意山顶风速。

3. 抵达营地
   - 补充饮水
4. 返回山谷

- [x] 地图
- [ ] 雨衣

| 路段 | 距离 |
| --- | ---: |
| 北坡 | 3 km |

\`\`\`text
09:00  →  12:30
\`\`\``

const theme = document.querySelector('button')!
theme.onclick = () => {
  const dark = document.documentElement.dataset.theme !== 'dark'
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  theme.setAttribute('aria-pressed', String(dark))
  theme.textContent = dark ? 'Light' : 'Dark'
}
if (new URLSearchParams(location.search).has('native')) {
  document.body.classList.add('native')
  const link = document.querySelector('footer a')!
  link.setAttribute('href', '?')
  link.textContent = 'Compare both ↗'
} else {
  import('./reference').then(({ render }) => render(sample))
}
mount(sample)
