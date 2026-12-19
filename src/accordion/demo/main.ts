import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'
import { Effect, Fiber, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import {
  Accordion,
  AccordionRoot,
  AccordionItem,
  AccordionHeader,
  AccordionTrigger,
  AccordionPanel,
} from 'effect-lobe-ui'

const items = [
  { key: 'size', title: '画布大小', children: '宽 1280 px，高 720 px。' },
  { key: 'grid', title: '网格', disabled: true, children: '间隔 8 px。' },
  { key: 'color', title: '背景颜色', children: '使用透明背景。' },
]
const Changed = UiSchema.TaggedEnum({ Open: { value: Schema.Array(Schema.String) }, Reset: {} })
const Demo = Html.component({
  name: 'AccordionDemo',
  props: Schema.Struct({ mode: Schema.String }),
  model: Schema.Struct({ value: Schema.Array(Schema.String) }),
  message: Changed,
}).make({
  init: () => ({ value: ['size'] }),
  update: {
    Open: ($, { value }) => $.evolve({ value }),
    Reset: ($) => $.evolve({ value: [] }),
  },
  view: (h, { value }) => {
    const { mode } = h.props
    const onValueChange = (value: readonly string[]) => Changed.Open({ value })
    if (mode === 'disabled')
      return AccordionRoot(h, {
        value,
        onValueChange,
        disabled: true,
        variant: 'filled',
        indicatorPlacement: 'inline',
        view: (appearance) =>
          AccordionItem(h, {
            ...appearance,
            value: 'size',
            view: (item) => [
              AccordionHeader(h, item, AccordionTrigger(h, item, items[0].title)),
              AccordionPanel(h, item, items[0].children),
            ],
          }),
      })
    if (mode === 'single')
      return Accordion(h, {
        items,
        value,
        onValueChange,
        multiple: false,
        variant: 'outlined',
        indicatorPlacement: 'end',
        keepMounted: true,
      })
    return Accordion(h, {
      value,
      onValueChange,
      items: items.map((item) =>
        item.key === 'color'
          ? {
              ...item,
              action: h.button.attr('type', 'button').on('click', Changed.Reset()).children('全部收起'),
            }
          : item,
      ),
    })
  },
})

const fibers = Array.from(document.querySelectorAll('section'), (section) =>
  Effect.runFork(
    Layer.launch(BrowserHost.mount(Demo, { mode: section.id }, section.querySelector('.effect')!)),
  ),
)
if (import.meta.hot) {
  import.meta.hot.accept()
  import.meta.hot.dispose(() => Effect.runPromise(Fiber.interruptAll(fibers)))
}
const theme = document.querySelector<HTMLButtonElement>('#theme')!
theme.onclick = () => {
  const dark = document.documentElement.dataset.theme !== 'dark'
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  theme.setAttribute('aria-pressed', String(dark))
  theme.querySelector('span')!.textContent = dark ? 'Light' : 'Dark'
}
if (new URLSearchParams(location.search).has('native')) {
  document.body.classList.add('native')
  document.querySelector('h1')!.textContent = 'Effect UI'
  const link = document.querySelector('footer a')!
  link.setAttribute('href', '?')
  link.textContent = 'Compare both ↗'
} else if (!import.meta.hot?.data.reference) {
  if (import.meta.hot) import.meta.hot.data.reference = true
  import('./reference').then(({ render }) => render(items))
}
