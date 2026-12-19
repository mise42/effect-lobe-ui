import { Effect, Fiber, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { Button, Checkbox, CheckboxGroup, RadioGroup, Switch } from 'effect-lobe-ui'

// Same samples as ./checks-reference.tsx, rendered by the native Effect components.
const row = 'display: flex; flex-wrap: wrap; align-items: center; gap: 16px'
const column = 'display: flex; flex-direction: column; gap: 16px; width: 100%'
const Strings = Schema.Array(Schema.String)

const CheckboxMessage = UiSchema.TaggedEnum({
  Grid: { checked: Schema.Boolean },
  Notify: { checked: Schema.Boolean },
  Partial: { checked: Schema.Boolean },
  Circle: { checked: Schema.Boolean },
})

export const CheckboxDemo = Html.component({
  name: 'CheckboxDemo',
  model: Schema.Struct({
    grid: Schema.Boolean,
    notify: Schema.Boolean,
    partial: Schema.Boolean,
    mixed: Schema.Boolean,
    circle: Schema.Boolean,
  }),
  message: CheckboxMessage,
}).make({
  init: () => ({ grid: false, notify: true, partial: false, mixed: true, circle: true }),
  update: {
    Grid: ($, { checked }) => $.evolve({ grid: checked }),
    Notify: ($, { checked }) => $.evolve({ notify: checked }),
    // Storing a click clears the half-ticked state, as Lobe's docs do with antd's pattern.
    Partial: ($, { checked }) => $.evolve({ partial: checked, mixed: false }),
    Circle: ($, { checked }) => $.evolve({ circle: checked }),
  },
  view: (h, m) =>
    h.div.attr('style', row).children(
      Checkbox(h, {
        key: 'grid',
        label: '显示网格',
        checked: m.grid,
        onChange: (checked) => CheckboxMessage.Grid({ checked }),
      }),
      Checkbox(h, {
        key: 'notify',
        label: '接收提醒',
        tabIndex: -1,
        checked: m.notify,
        onChange: (checked) => CheckboxMessage.Notify({ checked }),
      }),
      Checkbox(h, {
        key: 'partial',
        label: '部分完成',
        checked: m.partial,
        indeterminate: m.mixed,
        onChange: (checked) => CheckboxMessage.Partial({ checked }),
      }),
      Checkbox(h, { key: 'archived', label: '已归档', disabled: true }),
      Checkbox(h, { key: 'locked', label: '已锁定', checked: true, disabled: true }),
      Checkbox(h, {
        key: 'circle',
        label: '圆形',
        shape: 'circle',
        checked: m.circle,
        onChange: (checked) => CheckboxMessage.Circle({ checked }),
      }),
      Checkbox(h, {
        key: 'bare',
        ariaLabel: '无文字',
        checked: m.grid,
        onChange: (checked) => CheckboxMessage.Grid({ checked }),
      }),
    ),
})

const GroupMessage = UiSchema.TaggedEnum({ Layers: { value: Strings }, Guides: { value: Strings } })

export const CheckboxGroupDemo = Html.component({
  name: 'CheckboxGroupDemo',
  model: Schema.Struct({ layers: Strings, guides: Strings }),
  message: GroupMessage,
}).make({
  init: () => ({ layers: ['背景'], guides: ['水平'] }),
  update: {
    Layers: ($, { value }) => $.evolve({ layers: value }),
    Guides: ($, { value }) => $.evolve({ guides: value }),
  },
  view: (h, m) =>
    h.div.attr('style', column).children(
      CheckboxGroup(h, {
        key: 'layers',
        label: '图层',
        allLabel: '全部图层',
        options: ['背景', '线稿', '阴影', '高光'],
        value: m.layers,
        onChange: (value) => GroupMessage.Layers({ value }),
      }),
      CheckboxGroup(h, {
        key: 'guides',
        label: '辅助线',
        horizontal: false,
        options: ['水平', '垂直', { label: '对角', value: '对角', disabled: true }],
        value: m.guides,
        onChange: (value) => GroupMessage.Guides({ value }),
      }),
    ),
})

const RadioMessage = UiSchema.TaggedEnum({
  Sizing: { value: Schema.String },
  Format: { value: Schema.String },
})

export const RadioGroupDemo = Html.component({
  name: 'RadioGroupDemo',
  model: Schema.Struct({ sizing: Schema.NullOr(Schema.String), format: Schema.NullOr(Schema.String) }),
  message: RadioMessage,
}).make({
  init: () => ({ sizing: '小号', format: null }),
  update: {
    Sizing: ($, { value }) => $.evolve({ sizing: value }),
    Format: ($, { value }) => $.evolve({ format: value }),
  },
  view: (h, m) =>
    h.div.attr('style', column).children(
      RadioGroup(h, {
        key: 'sizing',
        label: '画布尺寸',
        options: ['小号', '中号', '大号', { label: '原始', value: '原始', disabled: true }],
        value: m.sizing,
        onChange: (value) => RadioMessage.Sizing({ value }),
      }),
      RadioGroup(h, {
        key: 'format',
        ariaLabel: '导出格式',
        horizontal: false,
        options: [
          { label: 'JPG', value: 'jpg', description: '适合压缩照片' },
          { label: 'PNG', value: 'png', description: '支持透明背景' },
        ],
        value: m.format,
        onChange: (value) => RadioMessage.Format({ value }),
      }),
    ),
})

const SwitchMessage = UiSchema.TaggedEnum({
  Set: { key: Schema.String, checked: Schema.Boolean },
})
const Flags = Schema.Record(Schema.String, Schema.Boolean)

export const SwitchDemo = Html.component({
  name: 'SwitchDemo',
  model: Schema.Struct({ flags: Flags }),
  message: SwitchMessage,
}).make({
  init: () => ({ flags: { save: true, sync: false, compact: true, dense: false, updates: true } }),
  update: {
    Set: ($, { key, checked }) => $.evolve({ flags: { ...$.model.flags, [key]: checked } }),
  },
  view: (h, m) => {
    const set = (key: string) => (checked: boolean) => SwitchMessage.Set({ key, checked })
    return h.div.attr('style', column).children(
      h.div.attr('style', row).children(
        Switch(h, { key: 'save', ariaLabel: '自动保存', checked: m.flags.save!, onChange: set('save') }),
        Switch(h, { key: 'sync', ariaLabel: '同步', checked: m.flags.sync!, onChange: set('sync') }),
        Switch(h, {
          key: 'compact',
          ariaLabel: '紧凑',
          size: 'small',
          checked: m.flags.compact!,
          onChange: set('compact'),
        }),
        Switch(h, {
          key: 'dense',
          ariaLabel: '密集',
          size: 'small',
          checked: m.flags.dense!,
          onChange: set('dense'),
        }),
        Switch(h, { key: 'off', ariaLabel: '已停用', checked: true, disabled: true, onChange: set('off') }),
        Switch(h, {
          key: 'busy',
          ariaLabel: '保存中',
          checked: false,
          loading: true,
          onChange: set('busy'),
        }),
      ),
      h.div.attr('style', 'width: 360px').children(
        Switch(h, {
          key: 'updates',
          label: '新版本提醒',
          description: '有新版本可用时通知我',
          checked: m.flags.updates!,
          onChange: set('updates'),
        }),
      ),
    )
  },
})

const ControlledMessage = UiSchema.TaggedEnum({
  Boards: { value: Strings },
  Status: { value: Schema.String },
  Starred: { checked: Schema.Boolean },
  Refused: {},
  Reset: {},
})
const initial = { boards: ['A 画板'], status: '草稿' as string | null, starred: false, refused: 0 }

export const ControlledDemo = Html.component({
  name: 'ControlledDemo',
  model: Schema.Struct({
    boards: Strings,
    status: Schema.NullOr(Schema.String),
    starred: Schema.Boolean,
    refused: Schema.Number,
  }),
  message: ControlledMessage,
}).make({
  init: () => initial,
  update: {
    Boards: ($, { value }) => $.evolve({ boards: value }),
    Status: ($, { value }) => $.evolve({ status: value }),
    Starred: ($, { checked }) => $.evolve({ starred: checked }),
    // The parent keeps the lock unticked, so the checkbox must stay unticked too.
    Refused: ($) => $.evolve({ refused: $.model.refused + 1 }),
    Reset: () => initial,
  },
  view: (h, m) =>
    h.div.attr('style', column).children(
      CheckboxGroup(h, {
        key: 'boards',
        label: '画板',
        allLabel: '全选',
        options: ['A 画板', 'B 画板', 'C 画板'],
        value: m.boards,
        onChange: (value) => ControlledMessage.Boards({ value }),
      }),
      RadioGroup(h, {
        key: 'status',
        ariaLabel: '状态',
        options: ['草稿', '成品'],
        value: m.status,
        onChange: (value) => ControlledMessage.Status({ value }),
      }),
      h.div.attr('style', row).children(
        Switch(h, {
          key: 'starred',
          ariaLabel: '仅看收藏',
          checked: m.starred,
          onChange: (checked) => ControlledMessage.Starred({ checked }),
        }),
        Checkbox(h, {
          key: 'lock',
          label: '锁定（父组件拒绝）',
          checked: false,
          onChange: () => ControlledMessage.Refused(),
        }),
        Button(h, { label: '重置', onPress: ControlledMessage.Reset() }),
      ),
      h.output.children(
        `画板=${m.boards.join('、') || '无'} · 状态=${m.status ?? '无'} · 仅看收藏=${m.starred ? '开' : '关'} · 拒绝=${m.refused}`,
      ),
    ),
})

export function mount() {
  const slot = (name: string) => document.querySelector(`#${name} .effect`)!
  const fiber = Effect.runFork(
    Layer.launch(
      Layer.mergeAll(
        BrowserHost.mount(CheckboxDemo, {}, slot('Checkbox')),
        BrowserHost.mount(CheckboxGroupDemo, {}, slot('CheckboxGroup')),
        BrowserHost.mount(RadioGroupDemo, {}, slot('RadioGroup')),
        BrowserHost.mount(SwitchDemo, {}, slot('Switch')),
        BrowserHost.mount(ControlledDemo, {}, slot('Controlled')),
      ),
    ),
  )
  if (import.meta.hot) {
    import.meta.hot.accept((next) => next?.mount())
    import.meta.hot.dispose(() => Effect.runPromise(Fiber.interrupt(fiber)))
  }
}
