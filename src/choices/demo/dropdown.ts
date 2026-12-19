import { Effect, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { DropdownMenu, Select } from 'effect-lobe-ui'
import 'effect-lobe-ui/style.css'

const items = [
  { label: 'Copy', value: 'copy' },
  { label: 'Paste', value: 'paste', disabled: true },
  { label: 'Remove', value: 'remove', danger: true, icon: [['path', { d: 'M6 6l12 12M6 18L18 6' }]] },
] as const
const Menu = DropdownMenu('Actions', items)
const More = DropdownMenu('More', items)
const dots = [5, 12, 19].map((cx) => ['circle', { cx, cy: 12, r: 1 }] as const)
const Color = Select('Color', [
  { label: 'Blue', value: 'blue' },
  { label: 'Red', value: 'red' },
])
const palette = [
  {
    label: 'Warm',
    options: [
      { label: 'Amber', value: 'a' },
      { label: 'Rose', value: 'r' },
    ],
  },
  { label: 'Cool', disabled: true, options: [{ label: 'Sky', value: 's' }] },
  { label: 'Mint', value: 'm' },
]
const Shades = Select.multiple('Shades', palette)
const Shade = Select('Shade', palette)
const Swatches = Select.multiple('Swatches', palette)
const Display = DropdownMenu('Display')
const message = UiSchema.TaggedEnum({
  Picked: { value: Schema.String },
  Color: { value: Schema.String },
  Shades: { value: Schema.Array(Schema.String) },
  Labels: { checked: Schema.Boolean },
})
const Demo = Html.component({
  name: 'MenuExample',
  model: Schema.Struct({
    history: Schema.String,
    color: Schema.String,
    shades: Schema.Array(Schema.String),
    labels: Schema.Boolean,
  }),
  message,
}).make({
  init: () => ({ history: '', color: '', shades: [], labels: false }),
  update: {
    Picked: ($, { value }) => $.evolve({ history: $.model.history + value }),
    Color: ($, { value }) => $.evolve({ color: value, history: $.model.history + `[${value}]` }),
    Shades: ($, { value }) => $.evolve({ shades: value }),
    Labels: ($, { checked }) => $.evolve({ labels: checked }),
  },
  view: (h, { history, color, shades, labels }) =>
    h.form.attr('style', 'display:flex;flex-wrap:wrap;gap:12px;align-items:center;padding:32px').children(
      Menu(h, {
        props: history ? { items } : {},
        onEmit: { Picked: ({ value }) => message.Picked({ value }) },
      }),
      Color(h, {
        props: {
          name: 'color',
          required: true,
          allowClear: true,
          placeholder: 'Choose color',
          value: color,
          loading: !color,
        },
        onEmit: { Picked: ({ value }) => message.Color({ value }) },
      }),
      More(h, {
        key: 'more',
        props: { placement: 'bottomRight', triggerIcon: dots },
        onEmit: { Picked: ({ value }) => message.Picked({ value }) },
      }),
      Shades(h, {
        props: { name: 'shades', showSearch: true, allowClear: true, placeholder: 'Shades', value: shades },
        onEmit: { Picked: ({ value }) => message.Shades({ value }) },
      }),
      Display(h, {
        key: 'display',
        props: {
          items: [
            { type: 'checkbox', label: 'Labels', value: 'labels', checked: labels, desc: 'Show names' },
            { type: 'divider' },
            { type: 'checkbox', label: 'Compact', value: 'compact', checked: false, closeOnClick: true },
          ],
        },
        slots: { trigger: h.strong('Display ▾'), header: 'Appearance', footer: h.small('View settings') },
        onEmit: {
          Picked: ({ value, checked }) =>
            value === 'labels' && checked !== undefined
              ? message.Labels({ checked })
              : message.Picked({ value }),
        },
      }),
      Shade(h, {
        key: 'shade',
        props: { showSearch: true, placeholder: 'Shade' },
        onEmit: { Picked: ({ value }) => message.Picked({ value }) },
      }),
      Swatches(h, {
        key: 'swatches',
        props: { placeholder: 'Swatches', value: shades },
        onEmit: { Picked: ({ value }) => message.Shades({ value }) },
      }),
      h.output(history),
    ),
})
Effect.runFork(Layer.launch(BrowserHost.mount(Demo, {}, document.querySelector('main')!)))
