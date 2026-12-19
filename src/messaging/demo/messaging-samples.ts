import { Effect, Fiber, Layer, Schema } from 'effect'
import { Command, UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { ToastProvider } from 'effect/ui/kit'
import { ActionIcon, Button, Flexbox, ToastHost, Tooltip, TooltipGroup, toast } from 'effect-lobe-ui'
import { icons } from '../../../demo/icons'

const Tip = Schema.NullOr(Schema.Literals(['edit', 'save', 'delete', 'export', 'layout', 'link']))
const TooltipMessage = UiSchema.TaggedEnum({ SetTip: { tip: Tip } })

// One Model field serves the toolbar: accepting the next tooltip's open closes the previous.
const TooltipDemo = Html.component({
  name: 'TooltipDemo',
  model: Schema.Struct({ tip: Tip }),
  message: TooltipMessage,
}).make({
  init: () => ({ tip: null }),
  update: { SetTip: ($, { tip }) => $.evolve({ tip }) },
  view: (h, { tip }) => {
    const toggle = (name: typeof Tip.Type & string) => (open: boolean) =>
      TooltipMessage.SetTip({ tip: open ? name : tip === name ? null : tip })
    const iconButton = (label: string, icon: (typeof icons)[keyof typeof icons]) =>
      ActionIcon(h, { label, icon, size: 'small' })
    return h.div.class('tooltip-demo').children(
      TooltipGroup(h, {
        content: [
          Tooltip(h, {
            key: 'edit',
            open: tip === 'edit',
            onOpenChange: toggle('edit'),
            title: ['编辑'],
            trigger: iconButton('编辑', icons.pencil),
          }),
          Tooltip(h, {
            key: 'save',
            open: tip === 'save',
            onOpenChange: toggle('save'),
            title: ['保存'],
            trigger: iconButton('保存', icons.check),
          }),
          Tooltip(h, {
            key: 'delete',
            open: tip === 'delete',
            onOpenChange: toggle('delete'),
            title: ['删除'],
            arrow: true,
            placement: 'bottom',
            trigger: iconButton('删除', icons.trash),
          }),
        ],
      }),
      Tooltip(h, {
        key: 'export',
        open: tip === 'export',
        onOpenChange: toggle('export'),
        title: ['导出当前筛选的全部数据，最多 5000 行，完成后即可下载。'],
        describesTrigger: true,
        placement: 'right',
        trigger: Button(h, { label: '导出' }),
      }),
      Tooltip(h, {
        key: 'layout',
        open: tip === 'layout',
        onOpenChange: toggle('layout'),
        title: ['所有更改已保存'],
        trigger: Flexbox(h.div, { horizontal: true, gap: 4 }).children(h.span('已同步')),
      }),
      Tooltip(h, {
        key: 'link',
        open: tip === 'link',
        onOpenChange: toggle('link'),
        describesTrigger: true,
        title: ['查看通知示例'],
        trigger: h.a.attr('href', '#Toast').children('通知'),
      }),
    )
  },
})

const ButtonsMessage = UiSchema.TaggedEnum({
  Success: {},
  Error: {},
  Plain: {},
  Load: {},
  Synced: {},
  Repeat: {},
  Burst: {},
  DismissSync: {},
})

const Sync = Command.make('MessagingDemo.Sync', { args: {}, mode: 'switch' }, () =>
  Effect.as(Effect.sleep(1500), ButtonsMessage.Synced()),
)

// Below the host, so it can post to it.
const ToastButtons = Html.component({
  name: 'ToastButtons',
  model: Schema.Struct({ n: Schema.Number, repeats: Schema.Number }),
  message: ButtonsMessage,
}).make({
  init: () => ({ n: 0, repeats: 0 }),
  update: {
    Success: ($) =>
      $.send(
        ToastProvider,
        toast.success({
          id: 'saved',
          title: '已保存',
          description: '更改已同步到所有设备。',
        }),
      ),
    Error: ($) =>
      $.send(
        ToastProvider,
        toast.error({
          id: 'failed',
          title: '提交失败',
          description: '网络中断，请稍后重试。',
          priority: 'high',
        }),
      ),
    Plain: ($) => $.send(ToastProvider, toast.info({ id: 'plain', description: '已复制链接' })),
    Load: ($) => $.send(ToastProvider, toast.loading({ id: 'sync', title: '同步中…' })).run(Sync.make({})),
    Synced: ($) =>
      $.send(
        ToastProvider,
        toast.update('sync', {
          type: 'success',
          title: '同步完成',
          duration: 3000,
        }),
      ),
    Repeat: ($) => {
      const repeats = $.model.repeats + 1
      return $.evolve({ repeats }).send(
        ToastProvider,
        toast.warning({
          id: 'repeat',
          title: '空间不足',
          description: `第 ${repeats} 次提醒`,
          duration: 4000,
        }),
      )
    },
    Burst: ($) => {
      const n = $.model.n
      const nth = (i: number) => toast.show({ id: `burst-${n + i}`, title: `通知 ${n + i}` })
      return $.evolve({ n: n + 6 })
        .send(ToastProvider, nth(1))
        .send(ToastProvider, nth(2))
        .send(ToastProvider, nth(3))
        .send(ToastProvider, nth(4))
        .send(ToastProvider, nth(5))
        .send(ToastProvider, nth(6))
    },
    DismissSync: ($) => $.send(ToastProvider, toast.dismiss('sync')),
  },
  view: (h) =>
    h.div.class('toast-actions').children(
      Button(h, {
        label: '成功',
        variant: 'primary',
        onPress: ButtonsMessage.Success(),
      }),
      Button(h, { label: '错误', onPress: ButtonsMessage.Error() }),
      Button(h, { label: '仅描述', onPress: ButtonsMessage.Plain() }),
      Button(h, { label: '加载→完成', onPress: ButtonsMessage.Load() }),
      Button(h, { label: '同 ID 刷新', onPress: ButtonsMessage.Repeat() }),
      Button(h, { label: '连发 6 条', onPress: ButtonsMessage.Burst() }),
      Button(h, { label: '关闭同步', onPress: ButtonsMessage.DismissSync() }),
    ),
})

const ToastMessage = UiSchema.TaggedEnum({
  Dismissed: { id: Schema.String },
  ToggleHost: {},
})

// The host lives here; the log shows which toasts the user closed or timed out.
const ToastDemo = Html.component({
  name: 'ToastDemo',
  model: Schema.Struct({
    mounted: Schema.Boolean,
    log: Schema.Array(Schema.String),
  }),
  message: ToastMessage,
}).make({
  init: () => ({ mounted: true, log: [] }),
  update: {
    Dismissed: ($, { id }) => $.evolve({ log: [...$.model.log, id] }),
    ToggleHost: ($) => $.evolve({ mounted: !$.model.mounted }),
  },
  view: (h, { mounted, log }) =>
    h.div.class('toast-stage').children(
      mounted
        ? ToastHost(h, {
            topLayer: false,
            content: [ToastButtons(h, {})],
            closeLabel: '关闭',
            onDismissed: (id) => ToastMessage.Dismissed({ id }),
          })
        : h.p.class('toast-unmounted').children('通知容器已卸载'),
      h.div.class('toast-controls').children(
        Button(h, {
          label: mounted ? '卸载容器' : '重新挂载',
          onPress: ToastMessage.ToggleHost(),
        }),
        h.output.class('toast-log').attr('aria-label', '关闭记录').children(log.join(' ')),
      ),
    ),
})

export function mount() {
  const app = Layer.mergeAll(
    BrowserHost.mount(TooltipDemo, {}, document.querySelector('#Tooltip .effect')!),
    BrowserHost.mount(ToastDemo, {}, document.querySelector('#Toast .effect')!),
  )
  const fiber = Effect.runFork(Layer.launch(app))
  if (import.meta.hot) {
    import.meta.hot.accept((next) => next?.mount())
    import.meta.hot.dispose(() => Effect.runPromise(Fiber.interrupt(fiber)))
  }
}
