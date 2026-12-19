import { Effect, Fiber, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { Button, Descriptions, Divider, Statistic, type DescriptionsItem } from 'effect-lobe-ui'

// Same samples as ./summary-reference.tsx. Empty values differ on purpose: Lobe leaves them blank.
const Static = { model: Schema.Struct({}), message: Schema.Never } as const

const album = <Msg>(_: Html.H<Msg>): ReadonlyArray<DescriptionsItem<Msg>> => [
  { label: '编号', value: 'ALB-00042' },
  { label: '名称', value: 'Mountain Collection' },
  { label: '总容量', value: 1280000, hint: 'KB · 原图' },
  { label: '张数', value: 12 },
  { label: '位置', value: null },
  { label: '备注', value: '', span: 2 },
  { label: '相册说明', value: '沿着山脊向西，记录从清晨到黄昏的光影', span: 2 },
]

const DescriptionsDemo = Html.component({ name: 'DescriptionsDemo', ...Static }).make({
  init: () => ({}),
  update: () => ({}),
  view: (h) =>
    Descriptions(h, {
      title: '相册信息',
      extra: Button(h, { label: '编辑' }),
      column: 2,
      items: album(h),
    }),
})

const DescriptionsBorderedDemo = Html.component({ name: 'DescriptionsBorderedDemo', ...Static }).make({
  init: () => ({}),
  update: () => ({}),
  view: (h) => Descriptions(h, { bordered: true, column: 2, items: album(h), empty: '暂无' }),
})

const StatisticDemo = Html.component({ name: 'StatisticDemo', ...Static }).make({
  init: () => ({}),
  update: () => ({}),
  view: (h) =>
    h.div
      .class('demo-statistics')
      .children(
        Statistic(h, { title: '总容量', value: 1280000, precision: 2, prefix: '≈' }),
        Statistic(h, { title: '同步进度', value: 3, suffix: '/ 11' }),
        Statistic(h, { title: '容量变化', value: '-1234.5' }),
        Statistic(h, { title: '保留时间', value: null, suffix: '天' }),
        Statistic(h, { title: '评分', value: 7.1234, precision: 2 }),
        Statistic(h, { title: '浏览量', loading: true }),
      ),
})

const DividerDemo = Html.component({ name: 'DividerDemo', ...Static }).make({
  init: () => ({}),
  update: () => ({}),
  view: (h) =>
    h.div.class('demo-dividers').children(
      h.span('相册信息'),
      Divider(h),
      h.span('图片预览设置'),
      Divider(h, { dashed: true }),
      Divider(h, { children: '导出设置' }),
      Divider(h, { dashed: true, children: '分享' }),
      h.div.class('demo-inline').children(
        'ALB-00042',
        Divider(h, { orientation: 'vertical' }),
        'RAW',
        Divider(h, {
          orientation: 'vertical',
          dashed: true,
        }),
        '2027-02-15',
      ),
    ),
})

// Native only: the same items at a width you pick, columns 1 / 2 / 3 at xs / sm / md.
const widths = [360, 640, 900] as const
const ResponsiveMessage = UiSchema.TaggedEnum({ Resize: { width: Schema.Number } })

const ResponsiveDemo = Html.component({
  name: 'ResponsiveDemo',
  model: Schema.Struct({ width: Schema.Number }),
  message: ResponsiveMessage,
}).make({
  init: () => ({ width: 640 }),
  update: {
    Resize: ($, { width }) => $.evolve({ width }),
  },
  view: (h, model) =>
    h.div.class('demo-responsive').children(
      h.div
        .class('demo-widths')
        .attrs({ role: 'group', 'aria-label': '容器宽度' })
        .children(
          ...widths.map((width) =>
            h.button
              .attrs({ type: 'button', 'aria-pressed': model.width === width ? 'true' : 'false' })
              .on('click', ResponsiveMessage.Resize({ width }))
              .children(`${width}px`),
          ),
        ),
      h.div
        .class('demo-frame')
        .style({ width: `${model.width}px` })
        .children(
          Descriptions(h, {
            bordered: true,
            column: { xs: 1, sm: 2, md: 3 },
            items: [...album(h), { label: '创建日期', value: '2026-12-01' }],
          }),
        ),
    ),
})

export function mount() {
  const slot = (name: string) => document.querySelector(`#${name} .effect`)!
  const app = Layer.mergeAll(
    BrowserHost.mount(DescriptionsDemo, {}, slot('Descriptions')),
    BrowserHost.mount(DescriptionsBorderedDemo, {}, slot('DescriptionsBordered')),
    BrowserHost.mount(StatisticDemo, {}, slot('Statistic')),
    BrowserHost.mount(DividerDemo, {}, slot('Divider')),
    BrowserHost.mount(ResponsiveDemo, {}, slot('Responsive')),
  )
  const fiber = Effect.runFork(Layer.launch(app))
  if (import.meta.hot) {
    import.meta.hot.accept((next) => next?.mount())
    import.meta.hot.dispose(() => Effect.runPromise(Fiber.interrupt(fiber)))
  }
}
