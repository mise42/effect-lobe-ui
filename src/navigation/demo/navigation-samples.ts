import { Effect, Fiber, Layer, Schema } from 'effect'
import { UiSchema, type View } from 'effect/ui'
import { BrowserHost, Html, HtmlSubscription } from 'effect/ui/html'
import {
  Breadcrumb,
  Icon,
  Steps,
  Tabs,
  TabsRoot,
  TabsList,
  TabsIndicator,
  TabsTab,
  TabsPanel,
  type IconNode,
} from 'effect-lobe-ui'
import {
  albumTabs,
  compactSteps,
  crumbs,
  failedUpload,
  guide,
  longCrumbs,
  manyTabs,
  progress,
  upload,
} from './navigation-data'
import type { RowName } from './navigation-main'

const Message = UiSchema.TaggedEnum({
  Picked: { key: Schema.String },
  Clicked: { title: Schema.String },
  Resized: { narrow: Schema.Boolean },
})
type Msg = typeof Message.Type
type H = Html.H<Msg>
const Model = Schema.Struct({ active: Schema.String, log: Schema.String, narrow: Schema.Boolean })

// Lucide 1.94 FileText (ISC), the icon the reference side draws.
const fileText: IconNode = [
  [
    'path',
    {
      d: 'M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z',
    },
  ],
  ['path', { d: 'M14 2v5a1 1 0 0 0 1 1h5' }],
  ['path', { d: 'M10 9H8' }],
  ['path', { d: 'M16 13H8' }],
  ['path', { d: 'M16 17H8' }],
]

const onChange = (key: string) => Message.Picked({ key })
const panels = (h: H) =>
  albumTabs.map(({ key, label, panel, disabled }) => ({
    key,
    label,
    disabled,
    children: h.div.children(panel),
  }))
const plain = albumTabs.map(({ key, label, disabled }) => ({ key, label, disabled }))
const log = (h: H, text: string) => h.div.class('log').attr('data-probe', 'log').children(text)

const samples: Record<RowName, (h: H, model: typeof Model.Type) => View.Content<Msg>> = {
  'tabs-rounded': (h, { active }) =>
    Tabs(h, { items: panels(h), activeKey: active, onChange, label: '相册详情' }),
  'tabs-square': (h, { active }) =>
    Tabs(h, {
      items: plain.map((item, i) =>
        i === 0 ? { ...item, icon: Icon(h, { icon: fileText, size: 16 }) } : item,
      ),
      activeKey: active,
      onChange,
      variant: 'square',
      size: 'large',
    }),
  'tabs-point': (h) => Tabs(h, { items: plain, variant: 'point', size: 'small' }),
  'tabs-vertical': (h) =>
    TabsRoot(h, {
      tabs: plain.map(({ key, disabled }) => ({ value: key, disabled, keepMounted: key === 'info' })),
      orientation: 'vertical',
      activateOnFocus: true,
      loopFocus: false,
      view: (ctx) => [
        TabsList(h, ctx, {
          label: '相册详情',
          children: [
            TabsIndicator(h, ctx),
            ...plain.map(({ key, label }) => TabsTab(h, ctx, { value: key, children: label })),
          ],
        }),
        ...panels(h).map(({ key, children }) => TabsPanel(h, ctx, { value: key, children })),
      ],
    }),
  'tabs-overflow': (h) =>
    h.div.class('narrow').children(
      Tabs(h, {
        items: manyTabs,
        defaultActiveKey: 't5',
        onChange,
        className: 'places',
        classNames: { root: 'compact', tab: 'place' },
        style: { width: '90%' },
        styles: { root: { width: '100%' } },
      }),
    ),
  breadcrumb: (h, model) =>
    h.div.children(
      Breadcrumb(h, {
        items: [
          { title: crumbs.home, href: '#home', onClick: Message.Clicked({ title: crumbs.home }) },
          { title: crumbs.list, onClick: Message.Clicked({ title: crumbs.list }) },
          { title: crumbs.current },
        ],
      }),
      log(h, model.log),
    ),
  'breadcrumb-wrap': (h) =>
    h.div.class('narrow').children(
      Breadcrumb(h, {
        items: longCrumbs.map((title, i) =>
          i < longCrumbs.length - 1 ? { title, href: `#${i}` } : { title },
        ),
      }),
    ),
  steps: (h, { narrow }) =>
    Steps(h, {
      items: progress,
      current: 1,
      label: '上传进度',
      orientation: narrow ? 'vertical' : 'horizontal',
    }),
  'steps-status': (h) => Steps(h, { items: failedUpload, current: 1, orientation: 'horizontal' }),
  'steps-vertical': (h) => Steps(h, { items: upload, current: 2, orientation: 'vertical' }),
  'steps-dot': (h) => Steps(h, { items: upload, current: 2, orientation: 'vertical', variant: 'dot' }),
  'steps-guide': (h) => Steps(h, { items: guide }),
}

const row = (name: RowName) =>
  Html.component({
    name: `Navigation-${name}`,
    model: Model,
    message: Message,
  }).make({
    init: () => ({ active: 'info', log: 'No clicks yet', narrow: false }),
    subscriptions: () => [
      name === 'steps' &&
        HtmlSubscription.onMediaQuery(compactSteps, (narrow) => Message.Resized({ narrow })),
    ],
    update: {
      Picked: ($, { key }) => $.evolve({ active: key }),
      Clicked: ($, { title }) => $.evolve({ log: `Clicked ${title}` }),
      Resized: ($, { narrow }) => $.evolve({ narrow }),
    },
    view: (h, model) => samples[name](h, model),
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
