import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'
import { Effect, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import {
  DraggablePanel,
  DraggablePanelBody,
  DraggablePanelRoot,
  DraggablePanelContent,
  DraggablePanelToggle,
  DraggablePanelHandle,
  DraggablePanelContainer,
  DraggablePanelHeader,
  DraggablePanelFooter,
} from 'effect-lobe-ui'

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
const common = {
  backgroundColor: 'var(--panel)',
  minWidth: 120,
  maxWidth: 260,
  defaultSize: { width: 180, height: 100 },
  showHandleWhenCollapsed: true,
}
const samples = {
  Right: { ...common, placement: 'right', collapseThreshold: 80 },
  Bottom: { ...common, placement: 'bottom', minHeight: 60, maxHeight: 150, showHandleWideArea: false },
  RTL: { ...common, placement: 'left', mode: 'float', expandable: false },
  Parts: { ...common, placement: 'left' },
} as const
export type Sample = (typeof samples)[keyof typeof samples]
const Message = UiSchema.TaggedEnum({
  Expand: { expand: Schema.Boolean },
  Resize: { size: Schema.Number, delta: Schema.Number },
  Preview: { size: Schema.Number },
})
for (const [i, [name, sample]] of Object.entries(samples).entries()) {
  const row = document.createElement('section')
  row.id = name
  row.innerHTML = `<h2><small>0${i + 1}</small>${name}</h2><div class="reference"></div><div class="effect"></div>`
  document.querySelector('#matrix')!.append(row)
  const axis = name === 'Bottom' ? 'height' : 'width'
  const Demo = Html.component({
    name: `Panel${name}`,
    model: Schema.Struct({
      expand: Schema.Boolean,
      size: Schema.Number,
      delta: Schema.Number,
      count: Schema.Number,
      preview: Schema.Number,
    }),
    message: Message,
  }).make({
    init: () => ({
      expand: true,
      size: sample.defaultSize[axis],
      delta: 0,
      count: 0,
      preview: sample.defaultSize[axis],
    }),
    update: {
      Expand: ($, { expand }) => $.evolve({ expand }),
      Resize: ($, { size, delta }) => $.evolve({ size, delta, count: $.model.count + 1, preview: size }),
      Preview: ($, { size }) => $.evolve({ preview: size }),
    },
    view: (h, m) =>
      h.div.children(
        h.div.class('stage').children(
          name === 'Parts'
            ? DraggablePanelRoot(h, {
                placement: 'left',
                defaultSize: 180,
                min: 120,
                max: 260,
                backgroundColor: sample.backgroundColor,
                onSizeChange: (size, delta) => Message.Resize({ size, delta }),
                onSizeDragging: (size) => Message.Preview({ size }),
                view: (p) => [
                  DraggablePanelToggle(h, p, { showHandleWhenCollapsed: true }),
                  DraggablePanelContent(h, p, {
                    children: DraggablePanelContainer(h, {
                      style: { height: '100%' },
                      children: [
                        DraggablePanelHeader(h, p, { title: 'Panel' }),
                        DraggablePanelBody(h, { children: 'Content' }),
                        DraggablePanelFooter(h, { children: 'Footer' }),
                      ],
                    }),
                  }),
                  DraggablePanelHandle(h, p),
                ],
              })
            : DraggablePanel(h, {
                ...sample,
                expand: name === 'Right' ? m.expand : undefined,
                onExpandChange: (expand) => Message.Expand({ expand }),
                size: name === 'Right' ? { width: m.size } : undefined,
                onSizeChange: (delta, size) =>
                  Message.Resize({ size: Number(size[axis]), delta: Number(delta[axis]) }),
                onSizeDragging: (_, size) => Message.Preview({ size: Number(size[axis]) }),
                children: DraggablePanelBody(h, { children: name === 'Bottom' ? '60–150 px' : '120–260 px' }),
              }),
        ),
        h.output.children(`${m.size} px · Δ ${m.delta} · commits ${m.count} · last ${m.preview}`),
      ),
  })
  Effect.runFork(Layer.launch(BrowserHost.mount(Demo, {}, row.querySelector('.effect')!)))
  if (!native)
    import('./reference').then(({ render }) => render(row.querySelector('.reference')!, name, sample))
}
