import { Effect, Fiber, Layer, Schema } from 'effect'
import { UiSchema, type View } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { Block, Center, Flexbox, PageHeader, Text } from 'effect-lobe-ui'
import type { RowName } from './layout-main'

const Message = UiSchema.TaggedEnum({ Clicked: {} })
type Msg = typeof Message.Type
type H = Html.H<Msg>

const chips = ['Draft', 'Getting started', 'Tutorials', 'Examples', 'Reference', 'Archived', 'Favorites']
const long = 'A practical guide to responsive layouts, typography and spacing for screens of all sizes'
const probe = (name: string) => ({ 'data-probe': name })
const chip = (h: H, label: string) => h.span.class('chip').children(label)
const button = (h: H, label: string, primary = false) =>
  h.button.class(primary ? 'btn primary' : 'btn').children(label)

export const samples: Record<RowName, (h: H, count: number) => View.Content<Msg>> = {
  center: (h) => Center(h.div, { width: 32, height: 32 }).attrs(probe('center')).children('…'),
  stacks: (h) =>
    h.div.class('grid3').children(
      ...[8, 12, 16].map((gap) =>
        Flexbox(h.div, { gap })
          .attrs(probe(`stack-${gap}`))
          .children(chip(h, `Gap ${gap}`), chip(h, 'Second'), chip(h, 'Third')),
      ),
    ),
  toolbar: (h) =>
    Flexbox(h.div, { horizontal: true, align: 'center', justify: 'space-between' })
      .attrs(probe('toolbar'))
      .children(Text(h.div, { strong: true }).children('Documents'), button(h, 'Export')),
  chips: (h) =>
    Flexbox(h.div, { horizontal: true, align: 'center', gap: 8, wrap: 'wrap' })
      .attrs(probe('chips'))
      .children(...chips.map((label) => chip(h, label))),
  actions: (h) =>
    Flexbox(h.div, { horizontal: true, justify: 'flex-end', gap: 8 })
      .attrs(probe('actions'))
      .children(button(h, 'Cancel'), button(h, 'Save', true)),
  section: (h) =>
    Flexbox(h.section, { gap: 12, paddingBlock: 8, paddingInline: 16 })
      .attrs(probe('section'))
      .children(
        Flexbox(h.div, { horizontal: true, align: 'center', gap: 12 })
          .attrs(probe('section-row'))
          .children(
            Flexbox(h.div, { flex: 1, style: { minWidth: '0' } })
              .attrs(probe('flex1'))
              .children(Text(h.div, { ellipsis: true }).children(long)),
            Flexbox(h.div, { width: 72, height: 32, align: 'center', justify: 'center' })
              .attrs(probe('fixed'))
              .children(chip(h, '72px')),
          ),
      ),
  'text-type': (h) =>
    Flexbox(h.div, { gap: 4 })
      .attrs(probe('text-type'))
      .children(
        Text(h.div, { type: 'secondary', fontSize: 12 })
          .attrs(probe('secondary'))
          .children('Updated 3 minutes ago'),
        Text(h.p, { type: 'danger', fontSize: 12 })
          .attrs({ role: 'alert', ...probe('danger') })
          .children('This file could not be opened.'),
        Text(h.div, { type: 'warning' }).attrs(probe('warning')).children('Unsaved changes'),
        Text(h.div, { type: 'success' }).attrs(probe('success')).children('Saved'),
      ),
  'text-heading': (h) =>
    Flexbox(h.div, { gap: 8 })
      .attrs(probe('text-heading'))
      .children(
        Text(h.h2, { fontSize: 16, weight: 600 }).attrs(probe('h2')).children('Document details'),
        Text(h.p).attrs(probe('p')).children('Paragraph text keeps the theme line height.'),
        Text(h.p, { type: 'secondary' }).attrs(probe('p-secondary')).children('Secondary paragraph'),
        Text(h.div, { strong: true }).attrs(probe('strong')).children('Strong label'),
      ),
  ellipsis: (h) =>
    h.div.class('narrow').children(
      Text(h.div, { ellipsis: true }).attrs(probe('plain')).children(long),
      Text(h.div, { ellipsis: { tooltipWhenOverflow: true } })
        .attrs(probe('overflow'))
        .children(long),
      Text(h.div, { ellipsis: { tooltipWhenOverflow: true } })
        .attrs(probe('fits'))
        .children('Short name'),
      Text(h.div, { type: 'secondary', fontSize: 12, ellipsis: true })
        .attrs(probe('secondary'))
        .children(long),
    ),
  'ellipsis-rows': (h) =>
    h.div.class('narrow').children(
      Text(h.div, { ellipsis: { rows: 2 } })
        .attrs(probe('rows'))
        .children(`${long}. Each example includes a preview and a short explanation.`),
      Text(h.div, { wordBreak: 'break-all', fontSize: 12 })
        .attrs(probe('break'))
        .children('sha256:9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08'),
    ),
  'text-misc': (h) =>
    Flexbox(h.div, { gap: 8 })
      .attrs(probe('text-misc'))
      .children(
        Text(h.div, { code: true }).attrs(probe('code')).children('README.md'),
        Text(h.div, { align: 'right' }).attrs(probe('right')).children('128 KB'),
        Text(h.div, { weight: 500 }).attrs(probe('w500')).children('Weight 500'),
      ),
  'block-outlined': (h) =>
    Block(h.div, { variant: 'outlined', padding: 16, gap: 8 })
      .attrs(probe('block'))
      .children(
        Text(h.div, { type: 'secondary' }).children('README.md'),
        Text(h.div, { strong: true, fontSize: 16 }).children('Getting started'),
      ),
  'block-variants': (h) =>
    Flexbox(h.div, { horizontal: true, gap: 12 })
      .attrs(probe('variants'))
      .children(
        Block(h.div, { padding: 12, flex: 1 }).attrs(probe('filled')).children('Filled'),
        Block(h.div, { variant: 'borderless', padding: 12, flex: 1 })
          .attrs(probe('borderless'))
          .children('Borderless'),
        Block(h.div, { variant: 'outlined', shadow: true, padding: 12, flex: 1 })
          .attrs(probe('shadow'))
          .children('Shadow'),
      ),
  'block-clickable': (h, count) =>
    Block(h.div, { variant: 'outlined', padding: 16, gap: 4, clickable: true })
      .attrs(probe('clickable'))
      .on('click', Message.Clicked())
      .children(
        Text(h.div, { strong: true }).children('Open document'),
        Text(h.div, { type: 'secondary', fontSize: 12 })
          .attrs(probe('count'))
          .children(`Clicked ${count} times`),
      ),
  'header-full': (h) =>
    PageHeader(h, {
      title: '我的文档',
      description: '查看最近编辑和收藏的文档。',
      action: button(h, '新建文档', true),
    }),
  'header-title': (h) => PageHeader(h, { title: 'Settings' }),
  'header-mark': (h) =>
    PageHeader(h, {
      title: 'Alex',
      description: 'Member since 2021',
      mark: h.div.class('avatar').children('A'),
    }),
}

const row = (name: RowName) =>
  Html.component({
    name: `Layout-${name}`,
    model: Schema.Struct({ count: Schema.Number }),
    message: Message,
  }).make({
    init: () => ({ count: 0 }),
    update: { Clicked: ($) => $.evolve({ count: $.model.count + 1 }) },
    view: (h, model) => samples[name](h, model.count),
  })

export function mount(names: readonly RowName[]) {
  const layers = names.map((name) =>
    BrowserHost.mount(row(name), {}, document.querySelector(`#${name} .effect`)!),
  )
  const fiber = Effect.runFork(Layer.launch(Layer.mergeAll(...(layers as [Layer.Layer<never>]))))
  if (import.meta.hot) {
    import.meta.hot.accept((next) => next?.mount(names))
    import.meta.hot.dispose(() => Effect.runPromise(Fiber.interrupt(fiber)))
  }
}
