import { Effect, Fiber, Layer, Schema } from 'effect'
import { UiSchema, type View } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { Button, Empty, LoadingDots, Progress, Skeleton, Spin } from 'effect-lobe-ui'

// Same samples as ./loading-reference.tsx, rendered by the native Effect components.
const inbox = [
  ['polyline', { points: '22 12 16 12 14 15 10 15 8 12 2 12' }],
  [
    'path',
    {
      d: 'M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11',
    },
  ],
] as const
const column = 'display: flex; flex-direction: column; gap: 16px; width: 100%'

function card<Msg>(h: Html.H<Msg>) {
  return h.div
    .attr(
      'style',
      'padding: 16px; border: 1px solid var(--lobe-color-border); border-radius: 8px; width: 100%; box-sizing: border-box',
    )
    .children(
      h.div.children('旅行相册'),
      h.div.attr('style', 'color: var(--lobe-color-text-secondary)').children('夏日海岸 · 24 张照片'),
    )
}

const still = (name: string, view: (h: Html.H<never>) => View.Content<never>) =>
  Html.component({
    name,
    model: Schema.Struct({}),
    message: Schema.Never,
  }).make({
    init: () => ({}),
    update: () => ({}),
    view,
  })

export const SpinDemo = still('SpinDemo', (h) =>
  h.div
    .attr('style', 'display: flex; align-items: center; gap: 24px')
    .children(
      Spin(h, { size: 'small' }),
      Spin(h, {}),
      Spin(h, { size: 'large' }),
      Spin(h, { size: 'large', percent: 60, key: 'ring' }),
      Spin(h, { size: 'large', variant: 'network' }),
    ),
)

const LoadingDotsDemo = still('LoadingDotsDemo', (h) =>
  h.div
    .style({ display: 'flex', alignItems: 'center', gap: '24px' })
    .children(
      LoadingDots(h),
      LoadingDots(h, { variant: 'typing', size: 6, gap: 0, color: '#528bff' }),
      LoadingDots(h, { variant: 'wave' }),
      LoadingDots(h, { variant: 'pulse' }),
      LoadingDots(h, { variant: 'orbit' }),
    ),
)

export const SpinOverlayDemo = still('SpinOverlayDemo', (h) =>
  h.div.children(Spin(h, { tip: '正在保存…', content: card(h) })),
)

export const SkeletonDemo = still('SkeletonDemo', (h) =>
  h.div
    .attr('style', column)
    .children(
      Skeleton(h, { type: 'text' }),
      Skeleton(h, { type: 'card' }),
      h.div
        .attr('style', 'display: flex; gap: 12px; align-items: center')
        .children(
          Skeleton(h, { width: 32, height: 32, radius: '50%' }),
          Skeleton(h, { style: { flex: 1 }, height: 16, animated: 'sweep', label: '正在加载照片摘要' }),
        ),
    ),
)

export const SkeletonChartDemo = still('SkeletonChartDemo', (h) =>
  h.div.children(Skeleton(h, { type: 'chart' })),
)

export const ProgressDemo = still('ProgressDemo', (h) =>
  h.div.attr('style', column).children(
    Progress(h, { percent: 40, key: 'upload', label: '上传照片', size: 6 }),
    Progress(h, {
      percent: 65,
      key: 'sync',
      label: '同步照片',
      status: 'active',
    }),
    Progress(h, {
      percent: 27,
      key: 'tasks',
      size: 9,
      label: '相册',
      format: (p) => `${Math.round((p * 11) / 100)}/11 项`,
    }),
    Progress(h, {
      percent: 100,
      key: 'export',
      label: '导出完成',
      status: 'success',
      size: 'large',
    }),
    Progress(h, {
      percent: 30,
      key: 'failed',
      label: '上传失败',
      status: 'exception',
      caption: '网络连接中断，请重试。',
      size: 'small',
    }),
  ),
)

export const ProgressCircleDemo = still('ProgressCircleDemo', (h) =>
  h.div.attr('style', 'display: flex; align-items: center; gap: 24px; flex-wrap: wrap').children(
    Progress(h, {
      type: 'circle',
      key: 'small',
      percent: 75,
      size: 'small',
      ariaLabel: '小号环形进度',
    }),
    Progress(h, {
      type: 'circle',
      key: 'middle',
      percent: 75,
      ariaLabel: '环形进度',
    }),
    Progress(h, { type: 'circle', key: 'custom', percent: 45, size: 56, ariaLabel: '自定义进度' }),
    Progress(h, {
      type: 'circle',
      key: 'large',
      percent: 100,
      status: 'success',
      size: 'large',
      label: '处理',
      caption: '11 项全部通过',
    }),
  ),
)

const EmptyMessage = UiSchema.TaggedEnum({ Add: {}, Browse: {} })

export const EmptyDemo = Html.component({
  name: 'EmptyDemo',
  model: Schema.Struct({ added: Schema.Number, browsed: Schema.Number }),
  message: EmptyMessage,
}).make({
  init: () => ({ added: 0, browsed: 0 }),
  update: {
    Add: ($) => $.evolve({ added: $.model.added + 1 }),
    Browse: ($) => $.evolve({ browsed: $.model.browsed + 1 }),
  },
  view: (h, { added, browsed }) =>
    h.div.attr('style', column).children(
      Empty(h, {
        icon: inbox,
        title: '还没有相册',
        description: '创建相册，整理你的照片。',
      }),
      Empty(h, {
        variant: 'dashed',
        title: '添加相册',
        description: '从模板选择或手动填写',
        onPress: EmptyMessage.Add(),
      }),
      Empty(h, {
        type: 'page',
        icon: inbox,
        title: '暂无收藏',
        description: '收藏的照片会出现在这里。',
        action: { label: '查看全部照片', onPress: EmptyMessage.Browse() },
      }),
      h.output
        .attr('style', 'color: var(--lobe-color-text-tertiary); font-size: 12px')
        .children(`Add ×${added} · Browse ×${browsed}`),
    ),
})

const LiveMessage = UiSchema.TaggedEnum({
  ToggleSaving: {},
  Step: {},
  ToggleUnknown: {},
})

/** Native only: switch the overlay, step a known amount and flip it to unknown. */
export const LiveDemo = Html.component({
  name: 'LiveDemo',
  model: Schema.Struct({
    saving: Schema.Boolean,
    sent: Schema.Number,
    unknown: Schema.Boolean,
  }),
  message: LiveMessage,
}).make({
  init: () => ({ saving: true, sent: 20, unknown: true }),
  update: {
    ToggleSaving: ($) => $.evolve({ saving: !$.model.saving }),
    Step: ($) =>
      $.evolve({
        sent: $.model.sent >= 100 ? 0 : $.model.sent + 20,
        unknown: false,
      }),
    ToggleUnknown: ($) => $.evolve({ unknown: !$.model.unknown }),
  },
  view: (h, { saving, sent, unknown }) => {
    const percent = unknown ? null : sent
    return h.div.attr('style', column).children(
      h.div.attr('style', 'display: flex; gap: 8px; flex-wrap: wrap').children(
        Button(h, {
          label: saving ? '停止保存' : '开始保存',
          onPress: LiveMessage.ToggleSaving(),
        }),
        Button(h, { label: '前进 20%', onPress: LiveMessage.Step() }),
        Button(h, {
          label: unknown ? '显示进度' : '未知进度',
          onPress: LiveMessage.ToggleUnknown(),
        }),
      ),
      Spin(h, { spinning: saving, tip: '正在保存…', content: card(h) }),
      h.div.attr('style', 'display: flex; align-items: center; gap: 24px').children(
        Spin(h, { label: '正在同步照片' }),
        Progress(h, {
          key: 'ring',
          type: 'circle',
          percent,
          ariaLabel: '同步进度',
        }),
      ),
      Progress(h, {
        key: 'line',
        percent,
        label: '导入照片',
        caption: unknown ? '正在估算剩余时间…' : undefined,
      }),
    )
  },
})

export function mount() {
  const slot = (name: string) => document.querySelector(`#${name} .effect`)!
  const fiber = Effect.runFork(
    Layer.launch(
      Layer.mergeAll(
        BrowserHost.mount(SpinDemo, {}, slot('Spin')),
        BrowserHost.mount(LoadingDotsDemo, {}, slot('LoadingDots')),
        BrowserHost.mount(SpinOverlayDemo, {}, slot('SpinOverlay')),
        BrowserHost.mount(SkeletonDemo, {}, slot('Skeleton')),
        BrowserHost.mount(SkeletonChartDemo, {}, slot('SkeletonChart')),
        BrowserHost.mount(ProgressDemo, {}, slot('Progress')),
        BrowserHost.mount(ProgressCircleDemo, {}, slot('ProgressCircle')),
        BrowserHost.mount(EmptyDemo, {}, slot('Empty')),
        BrowserHost.mount(LiveDemo, {}, slot('Live')),
      ),
    ),
  )
  if (import.meta.hot) {
    import.meta.hot.accept((next) => next?.mount())
    import.meta.hot.dispose(() => Effect.runPromise(Fiber.interrupt(fiber)))
  }
}
