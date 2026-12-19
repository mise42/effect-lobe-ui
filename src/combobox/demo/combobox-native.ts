import { Effect, Fiber, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { Button, Combobox, type ComboboxOption } from 'effect-lobe-ui'

const column = 'display: flex; flex-direction: column; gap: 14px; width: 100%; max-width: 320px'
const actions = 'display: flex; flex-wrap: wrap; gap: 8px'

const cities: ReadonlyArray<ComboboxOption> = [
  { value: 'beijing', label: '北京', keywords: 'beijing bj 首都' },
  { value: 'shanghai', label: '上海', keywords: 'shanghai sh 魔都' },
  { value: 'shenzhen', label: '深圳', keywords: 'shenzhen sz 特区' },
  { value: 'hangzhou', label: '杭州', keywords: 'hangzhou hz 西湖' },
  { value: 'chengdu', label: '成都', keywords: 'chengdu cd 天府' },
  { value: 'lhasa', label: '拉萨（维护中）', keywords: 'lhasa ls', disabled: true },
]

const timezones: ReadonlyArray<ComboboxOption> = [
  { value: 'Asia/Shanghai', label: '北京 / 上海 (UTC+8)', keywords: 'china cst' },
  { value: 'Asia/Tokyo', label: '东京 (UTC+9)', keywords: 'japan jst' },
  { value: 'Europe/London', label: '伦敦 (UTC+0)', keywords: 'uk gmt' },
  { value: 'America/New_York', label: '纽约 (UTC-5)', keywords: 'us est' },
]

const environments: ReadonlyArray<ComboboxOption> = [
  { value: 'dev', label: '开发环境', keywords: 'development' },
  { value: 'stage', label: '预发环境', keywords: 'staging' },
  { value: 'prod', label: '生产环境', keywords: 'production' },
]

const BasicMessage = UiSchema.TaggedEnum({
  Pick: { value: Schema.String },
})

export const BasicDemo = Html.component({
  name: 'ComboboxBasicDemo',
  model: Schema.Struct({ city: Schema.NullOr(Schema.String) }),
  message: BasicMessage,
}).make({
  init: () => ({ city: 'shanghai' as string | null }),
  update: {
    Pick: ($, { value }) => $.evolve({ city: value }),
  },
  view: (h, m) =>
    h.div.attr('style', column).children(
      Combobox(h, {
        key: 'city',
        label: '城市',
        options: cities,
        value: m.city,
        onChange: (value) => BasicMessage.Pick({ value }),
        texts: {
          placeholder: '搜索或选择城市',
          search: '输入城市、拼音或简称',
          empty: '未找到匹配城市',
        },
      }),
      h.output.children(`已选=${m.city ?? '无'}`),
    ),
})

const StatesMessage = UiSchema.TaggedEnum({
  Alpha: { value: Schema.String },
  Tz: { value: Schema.String },
})

export const StatesDemo = Html.component({
  name: 'ComboboxStatesDemo',
  model: Schema.Struct({
    alpha: Schema.NullOr(Schema.String),
    tz: Schema.NullOr(Schema.String),
  }),
  message: StatesMessage,
}).make({
  init: () => ({ alpha: null as string | null, tz: 'Asia/Shanghai' as string | null }),
  update: {
    Alpha: ($, { value }) => $.evolve({ alpha: value }),
    Tz: ($, { value }) => $.evolve({ tz: value }),
  },
  view: (h, m) =>
    h.div.attr('style', column).children(
      Combobox(h, {
        key: 'default',
        label: 'Default',
        options: ['Alpha', 'Beta', 'Gamma', 'Delta'],
        value: m.alpha,
        onChange: (value) => StatesMessage.Alpha({ value }),
      }),
      Combobox(h, {
        key: 'tz',
        label: '时区',
        options: timezones,
        value: m.tz,
        onChange: (value) => StatesMessage.Tz({ value }),
      }),
      Combobox(h, {
        key: 'disabled',
        label: '已禁用',
        options: [{ value: 'cn-east', label: '华东节点' }],
        value: 'cn-east',
        disabled: true,
      }),
    ),
})

const ControlledMessage = UiSchema.TaggedEnum({
  SetEnv: { value: Schema.NullOr(Schema.String) },
  Refused: { value: Schema.String },
  SetOpen: { open: Schema.Boolean },
  ToggleOpen: {},
  PickPanel: { value: Schema.String },
  Reset: {},
})

const controlledInitial = {
  env: 'dev' as string | null,
  refused: 0,
  lastRefused: '' as string,
  open: false,
  panelChoice: 'dev' as string | null,
}

export const ControlledDemo = Html.component({
  name: 'ComboboxControlledDemo',
  model: Schema.Struct({
    env: Schema.NullOr(Schema.String),
    refused: Schema.Number,
    lastRefused: Schema.String,
    open: Schema.Boolean,
    panelChoice: Schema.NullOr(Schema.String),
  }),
  message: ControlledMessage,
}).make({
  init: () => controlledInitial,
  update: {
    SetEnv: ($, { value }) => $.evolve({ env: value }),
    Refused: ($, { value }) =>
      $.evolve({ refused: $.model.refused + 1, lastRefused: value }),
    SetOpen: ($, { open }) => $.evolve({ open }),
    ToggleOpen: ($) => $.evolve({ open: !$.model.open }),
    PickPanel: ($, { value }) => $.evolve({ panelChoice: value }),
    Reset: () => controlledInitial,
  },
  view: (h, m) =>
    h.div.attr('style', column).children(
      Combobox(h, {
        key: 'env',
        label: '目标环境',
        options: environments,
        value: m.env,
        onChange: (value) => ControlledMessage.SetEnv({ value }),
        texts: { placeholder: '选择环境', search: '搜索环境', empty: '无匹配环境' },
      }),
      h.div.attr('style', actions).children(
        Button(h, { label: '设为生产', onPress: ControlledMessage.SetEnv({ value: 'prod' }) }),
        Button(h, { label: '清空', onPress: ControlledMessage.SetEnv({ value: null }) }),
        Button(h, { label: '失效值', onPress: ControlledMessage.SetEnv({ value: 'removed-env' }) }),
        Button(h, { label: '重置', onPress: ControlledMessage.Reset() }),
      ),
      Combobox(h, {
        key: 'locked',
        label: '锁定（父组件拒绝）',
        options: environments,
        value: 'dev',
        onChange: (value) => ControlledMessage.Refused({ value }),
        texts: { search: '搜索环境', empty: '无匹配环境' },
      }),
      Combobox(h, {
        key: 'controlled-open',
        label: '受控展开',
        options: environments,
        value: m.panelChoice,
        open: m.open,
        onOpenChange: (open) => ControlledMessage.SetOpen({ open }),
        onChange: (value) => ControlledMessage.PickPanel({ value }),
        texts: { search: '搜索环境', empty: '无匹配环境' },
      }),
      h.div.attr('style', actions).children(
        Button(h, {
          label: m.open ? '关闭浮层' : '外部展开',
          onPress: ControlledMessage.ToggleOpen(),
        }),
      ),
      h.output.children(
        `环境=${m.env ?? '无'} · 拒绝=${m.refused} · 展开=${m.open ? '开' : '关'} · 受控项=${m.panelChoice ?? '无'}`,
      ),
    ),
})

export function mount() {
  const slot = (name: string) => document.querySelector(`#${name} .effect`)!
  const fiber = Effect.runFork(
    Layer.launch(
      Layer.mergeAll(
        BrowserHost.mount(BasicDemo, {}, slot('Basic')),
        BrowserHost.mount(StatesDemo, {}, slot('States')),
        BrowserHost.mount(ControlledDemo, {}, slot('Controlled')),
      ),
    ),
  )
  if (import.meta.hot) {
    import.meta.hot.accept((next) => next?.mount())
    import.meta.hot.dispose(() => Effect.runPromise(Fiber.interrupt(fiber)))
  }
}
