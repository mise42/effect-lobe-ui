import { Effect, Fiber, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { InputNumber } from 'effect-lobe-ui'

const fmt = (v: number | null) => (v === null ? 'null' : String(v))

const BasicMsg = UiSchema.TaggedEnum({
  Qty: { value: Schema.NullOr(Schema.Number) },
  Price: { value: Schema.NullOr(Schema.Number) },
  Committed: { value: Schema.NullOr(Schema.Number) },
  Enter: {},
})

const BasicDemo = Html.component({
  name: 'InputNumberBasicDemo',
  model: Schema.Struct({
    qty: Schema.NullOr(Schema.Number),
    price: Schema.NullOr(Schema.Number),
    committed: Schema.NullOr(Schema.Number),
    enters: Schema.Number,
  }),
  message: BasicMsg,
}).make({
  init: () => ({ qty: null, price: 120, committed: 120, enters: 0 }),
  update: {
    Qty: ($, { value }) => $.evolve({ qty: value }),
    Price: ($, { value }) => $.evolve({ price: value }),
    Committed: ($, { value }) => $.evolve({ committed: value }),
    Enter: ($) => $.evolve({ enters: $.model.enters + 1 }),
  },
  view: (h, m) =>
    h.div.class('demo-num-stack').children(
      h.div.class('demo-num-field').children(
        h.label.class('demo-num-label').attr('for', 'effect-qty').children('数量（可空）'),
        InputNumber(h, {
          key: 'qty',
          id: 'effect-qty',
          value: m.qty,
          placeholder: '输入数量',
          locale: 'en-US',
          onChange: (value) => BasicMsg.Qty({ value }),
        }),
      ),
      h.div.class('demo-num-field').children(
        h.label.class('demo-num-label').attr('for', 'effect-price').children('单价'),
        InputNumber(h, {
          key: 'price',
          id: 'effect-price',
          value: m.price,
          prefix: '¥',
          suffix: '元',
          locale: 'en-US',
          onChange: (value) => BasicMsg.Price({ value }),
          onCommit: (value) => BasicMsg.Committed({ value }),
          onPressEnter: () => BasicMsg.Enter(),
        }),
      ),
      h.output
        .class('demo-num-out')
        .children(`数量: ${fmt(m.qty)} · 单价: ${fmt(m.price)} · 提交: ${fmt(m.committed)} · 回车: ${m.enters}`),
    ),
})

const StepMsg = UiSchema.TaggedEnum({
  Decimal: { value: Schema.NullOr(Schema.Number) },
  Snapped: { value: Schema.NullOr(Schema.Number) },
})

const StepDemo = Html.component({
  name: 'InputNumberStepDemo',
  model: Schema.Struct({
    decimal: Schema.NullOr(Schema.Number),
    snapped: Schema.NullOr(Schema.Number),
  }),
  message: StepMsg,
}).make({
  init: () => ({ decimal: 0.1, snapped: 0.5 }),
  update: {
    Decimal: ($, { value }) => $.evolve({ decimal: value }),
    Snapped: ($, { value }) => $.evolve({ snapped: value }),
  },
  view: (h, m) =>
    h.div.class('demo-num-stack').children(
      h.div.class('demo-num-field').children(
        h.label.class('demo-num-label').attr('for', 'effect-decimal').children('小数步长'),
        InputNumber(h, {
          key: 'decimal',
          id: 'effect-decimal',
          value: m.decimal,
          min: 0,
          max: 10,
          step: 0.1,
          smallStep: 0.05,
          largeStep: 1,
          precision: 2,
          locale: 'en-US',
          onChange: (value) => StepMsg.Decimal({ value }),
        }),
      ),
      h.div.class('demo-num-field').children(
        h.label.class('demo-num-label').attr('for', 'effect-snapped').children('对齐步长'),
        InputNumber(h, {
          key: 'snapped',
          id: 'effect-snapped',
          value: m.snapped,
          min: 0,
          max: 5,
          step: 0.25,
          snapOnStep: true,
          locale: 'en-US',
          onChange: (value) => StepMsg.Snapped({ value }),
        }),
      ),
      h.output.class('demo-num-out').children(`小数: ${fmt(m.decimal)} · 对齐: ${fmt(m.snapped)}`),
    ),
})

const BoundsMsg = UiSchema.TaggedEnum({
  Bounded: { value: Schema.NullOr(Schema.Number) },
  Overflow: { value: Schema.NullOr(Schema.Number) },
})

const BoundsDemo = Html.component({
  name: 'InputNumberBoundsDemo',
  model: Schema.Struct({
    bounded: Schema.NullOr(Schema.Number),
    overflow: Schema.NullOr(Schema.Number),
  }),
  message: BoundsMsg,
}).make({
  init: () => ({ bounded: 10, overflow: 50 }),
  update: {
    Bounded: ($, { value }) => $.evolve({ bounded: value }),
    Overflow: ($, { value }) => $.evolve({ overflow: value }),
  },
  view: (h, m) => {
    const outOfRange = m.overflow !== null && (m.overflow < 0 || m.overflow > 100)
    return h.div.class('demo-num-stack').children(
      h.div.class('demo-num-field').children(
        h.label.class('demo-num-label').attr('for', 'effect-bounded').children('范围限值'),
        InputNumber(h, {
          key: 'bounded',
          id: 'effect-bounded',
          value: m.bounded,
          min: -5,
          max: 10,
          step: 1,
          largeStep: 5,
          changeOnWheel: true,
          locale: 'en-US',
          onChange: (value) => BoundsMsg.Bounded({ value }),
        }),
      ),
      h.div.class('demo-num-field').children(
        h.label.class('demo-num-label').attr('for', 'effect-overflow').children('越界校验'),
        InputNumber(h, {
          key: 'overflow',
          id: 'effect-overflow',
          value: m.overflow,
          min: 0,
          max: 100,
          allowOutOfRange: true,
          invalid: outOfRange,
          locale: 'en-US',
          onChange: (value) => BoundsMsg.Overflow({ value }),
        }),
      ),
      h.output.class('demo-num-out').children(`限值: ${fmt(m.bounded)} · 越界: ${fmt(m.overflow)}`),
    )
  },
})

const VariantMsg = UiSchema.TaggedEnum({
  Set: { field: Schema.String, value: Schema.NullOr(Schema.Number) },
})

const VariantsDemo = Html.component({
  name: 'InputNumberVariantsDemo',
  model: Schema.Struct({
    small: Schema.NullOr(Schema.Number),
    middle: Schema.NullOr(Schema.Number),
    large: Schema.NullOr(Schema.Number),
    filled: Schema.NullOr(Schema.Number),
    borderless: Schema.NullOr(Schema.Number),
    shadow: Schema.NullOr(Schema.Number),
    plain: Schema.NullOr(Schema.Number),
    invalid: Schema.NullOr(Schema.Number),
  }),
  message: VariantMsg,
}).make({
  init: () => ({
    small: 8,
    middle: 16,
    large: 24,
    filled: 42,
    borderless: 7,
    shadow: 12,
    plain: 100,
    invalid: 0,
  }),
  update: {
    Set: ($, { field, value }) => ({ ...$.model, [field]: value }),
  },
  view: (h, m) =>
    h.div.class('demo-num-grid').children(
      InputNumber(h, {
        key: 'small',
        label: '小号',
        size: 'small',
        value: m.small,
        locale: 'en-US',
        onChange: (value) => VariantMsg.Set({ field: 'small', value }),
      }),
      InputNumber(h, {
        key: 'middle',
        label: '中号',
        size: 'middle',
        value: m.middle,
        locale: 'en-US',
        onChange: (value) => VariantMsg.Set({ field: 'middle', value }),
      }),
      InputNumber(h, {
        key: 'large',
        label: '大号',
        size: 'large',
        value: m.large,
        locale: 'en-US',
        onChange: (value) => VariantMsg.Set({ field: 'large', value }),
      }),
      InputNumber(h, {
        key: 'filled',
        label: '填充变体',
        variant: 'filled',
        value: m.filled,
        locale: 'en-US',
        onChange: (value) => VariantMsg.Set({ field: 'filled', value }),
      }),
      InputNumber(h, {
        key: 'borderless',
        label: '无边框变体',
        variant: 'borderless',
        value: m.borderless,
        locale: 'en-US',
        onChange: (value) => VariantMsg.Set({ field: 'borderless', value }),
      }),
      InputNumber(h, {
        key: 'shadow',
        label: '阴影变体',
        shadow: true,
        value: m.shadow,
        locale: 'en-US',
        onChange: (value) => VariantMsg.Set({ field: 'shadow', value }),
      }),
      InputNumber(h, {
        key: 'plain',
        label: '无步进按钮',
        controls: false,
        value: m.plain,
        locale: 'en-US',
        onChange: (value) => VariantMsg.Set({ field: 'plain', value }),
      }),
      InputNumber(h, {
        key: 'invalid',
        label: '错误态',
        invalid: true,
        value: m.invalid,
        locale: 'en-US',
        onChange: (value) => VariantMsg.Set({ field: 'invalid', value }),
      }),
      InputNumber(h, {
        key: 'readonly',
        label: '只读示例',
        readOnly: true,
        value: 30,
        locale: 'en-US',
      }),
      InputNumber(h, {
        key: 'disabled',
        label: '禁用示例',
        disabled: true,
        value: 15,
        locale: 'en-US',
      }),
    ),
})

export function mount() {
  const slot = (id: string) => document.querySelector(`#${id} .effect`)!
  const app = Layer.mergeAll(
    BrowserHost.mount(BasicDemo, {}, slot('Basic')),
    BrowserHost.mount(StepDemo, {}, slot('Step')),
    BrowserHost.mount(BoundsDemo, {}, slot('Bounds')),
    BrowserHost.mount(VariantsDemo, {}, slot('Variants')),
  )
  const fiber = Effect.runFork(Layer.launch(app))
  if (import.meta.hot) {
    import.meta.hot.accept((next) => next?.mount())
    import.meta.hot.dispose(() => Effect.runPromise(Fiber.interrupt(fiber)))
  }
}
