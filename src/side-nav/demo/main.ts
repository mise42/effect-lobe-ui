import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'
import { Effect, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { DraggableSideNav, SideNav } from 'effect-lobe-ui'

const native = new URLSearchParams(location.search).has('native')
if (native) {
  document.body.classList.add('native')
  document.querySelector('h1')!.textContent = 'Effect UI'
  const link = document.querySelector('footer a')!
  link.setAttribute('href', '?')
  link.textContent = 'Compare both ↗'
}
const theme = document.querySelector('#theme')!
theme.addEventListener('click', () => {
  const dark = document.documentElement.dataset.theme !== 'dark'
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  theme.textContent = dark ? 'Light' : 'Dark'
})

const Msg = UiSchema.TaggedEnum({
  Expand: { expand: Schema.Boolean },
  Resize: { width: Schema.Number, delta: Schema.Number, complete: Schema.Boolean },
})
for (const [i, name] of ['Left', 'Right', 'Fixed', 'SideNav'].entries()) {
  const row = document.createElement('section')
  row.id = name
  row.innerHTML = `<h2><small>0${i + 1}</small>${name}</h2><div class="reference"></div><div class="effect"></div>`
  document.querySelector('#matrix')!.append(row)
  const right = name === 'Right'
  const fixed = name === 'Fixed'
  const Demo = Html.component({
    name: `Nav${name}`,
    message: Msg,
    model: Schema.Struct({ expand: Schema.Boolean, width: Schema.Number, status: Schema.String }),
  }).make({
    init: () => ({ expand: !right, width: 240, status: '' }),
    update: {
      Expand: ($, { expand }) => $.evolve({ expand }),
      Resize: ($, { width, delta, complete }) =>
        $.evolve({
          width: complete && $.model.expand ? width : $.model.width,
          status: `${complete ? 'Width' : 'Dragging'}: ${width} (${delta})`,
        }),
    },
    view: (h, m) =>
      name === 'SideNav'
        ? h.div.class('rail').children(
            SideNav(h, {
              avatar: h.b.children('A'),
              topActions: [
                h.a.attr('href', '#Left').children('01'),
                h.a.attr('href', '#Right').children('02'),
              ],
              bottomActions: h.a.attr('href', '#theme').children('↑'),
            }),
          )
        : h.div.children(
            h.div.class('frame').children(
              DraggableSideNav(h, {
                placement: right ? 'right' : 'left',
                expand: right ? m.expand : undefined,
                width: right ? m.width : undefined,
                minWidth: right ? 80 : undefined,
                maxWidth: 320,
                showHandleWhenCollapsed: true,
                showHandleHighlight: true,
                expandable: !fixed,
                resizable: !fixed,
                showBorder: !fixed,
                header: (open) => h.b.children(open ? 'Library' : 'L'),
                body: (open) => (open ? '01    Recent\n02    Favorites\n03    Archive' : '01\n02\n03'),
                footer: (open) => (open ? '3 collections' : '3'),
                onExpandChange: (expand) => Msg.Expand({ expand }),
                onWidthDragging: ({ width: delta }, width) => Msg.Resize({ width, delta, complete: false }),
                onWidthChange: ({ width: delta }, width) => Msg.Resize({ width, delta, complete: true }),
              }),
            ),
            h.output.children(m.status),
          ),
  })
  Effect.runFork(Layer.launch(BrowserHost.mount(Demo, {}, row.querySelector('.effect')!)))
  if (!native) import('./reference').then(({ render }) => render(row.querySelector('.reference')!, name))
}
