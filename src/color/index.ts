import { Effect, Queue, Schema, Stream } from 'effect'
import { Command, Mount, UiSchema, View } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { Popover, Slider } from 'effect/ui/kit'
import { Icon } from '../actions'

const HSVA = Schema.Struct({ h: Schema.Number, s: Schema.Number, v: Schema.Number, a: Schema.Number })
type Color = typeof HSVA.Type
const clamp = (n: number, max = 1) => Math.max(0, Math.min(n, max))
const percent = (n: number) => Math.round(n * 100)
const byte = (n: number) => Math.round(n).toString(16).padStart(2, '0')

function fromRgb([r, g, b]: number[], a: number, fallback: number): Color {
  const max = Math.max(r, g, b),
    d = max - Math.min(r, g, b)
  if (!d) return { h: fallback, s: 0, v: max / 255, a }
  const sector = max === r ? (g - b) / d : max === g ? 2 + (b - r) / d : 4 + (r - g) / d
  return { h: (sector * 60 + 360) % 360, s: d / max, v: max / 255, a }
}

// Keep hex independent of the browser, including RGB at zero opacity.
function parse(value: string, h = 0): Color {
  if (/^#?(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(value)) {
    const raw = value.replace(/^#/, '')
    const hex = raw.length < 5 ? raw.replace(/./g, '$&$&') : raw
    const bytes = hex.match(/../g)!.map((x) => parseInt(x, 16))
    return fromRgb(bytes, (bytes[3] ?? 255) / 255, h)
  }
  if (value === 'transparent') return { h, s: 0, v: 0, a: 0 }
  if (value && !value.startsWith('var(') && typeof document !== 'undefined') {
    const ctx = document.createElement('canvas').getContext('2d')
    if (ctx) {
      ctx.fillStyle = value
      if (ctx.fillStyle.startsWith('#')) return parse(ctx.fillStyle, h)
      const parts = ctx.fillStyle.match(/[\d.]+/g)?.map(Number)
      if (parts?.length === 4 && ctx.fillStyle.startsWith('rgba(')) return fromRgb(parts, parts[3], h)
      ctx.fillRect(0, 0, 1, 1)
      const data = ctx.getImageData(0, 0, 1, 1).data
      return fromRgb([...data], data[3] / 255, h)
    }
  }
  return { h, s: 0, v: 0, a: 1 }
}
function rgb({ h, s, v }: Color) {
  return [5, 3, 1].map((n) => {
    const k = (n + h / 60) % 6
    return Math.round(255 * v * (1 - s * clamp(Math.min(k, 4 - k))))
  })
}
function hsl({ h, s, v }: Color) {
  const l = v * (1 - s / 2)
  return [Math.round(h), l === 0 || l === 1 ? 0 : percent((v - l) / Math.min(l, 1 - l)), percent(l)]
}
function format(c: Color, alpha = false) {
  return '#' + rgb(c).map(byte).join('') + (alpha ? byte(c.a * 255) : '')
}

const optionalString = Schema.optional(Schema.String)
const flag = Schema.optional(Schema.Boolean)
const Format = Schema.Literals(['hex', 'rgb', 'hsl'])
const common = {
  value: optionalString,
  defaultValue: optionalString,
  className: optionalString,
  style: optionalString,
}
const PickerProps = Schema.Struct({
  ...common,
  alpha: flag,
  disabled: flag,
  showText: flag,
  recent: flag,
  presets: Schema.optional(Schema.Array(Schema.String)),
  size: Schema.optional(Schema.Literals(['small', 'middle', 'large'])),
  trigger: Schema.optional(Schema.Literals(['swatch', 'field', 'chip'])),
  defaultFormat: Schema.optional(Format),
  ariaLabel: optionalString,
  custom: flag,
  pressed: flag,
})
export type ColorPickerProps = typeof PickerProps.Type
const Events = UiSchema.TaggedEnum({ Changed: { value: Schema.String }, Completed: { value: Schema.String } })
const Msg = UiSchema.TaggedEnum({
  Open: { open: Schema.Boolean },
  Sync: {},
  Format: { format: Format },
  Draft: { field: Schema.String, text: Schema.String },
  Edit: { color: HSVA, complete: Schema.Boolean },
  Reset: {},
  Area: { s: Schema.Number, v: Schema.Number, complete: Schema.Boolean },
  Tab: { recent: Schema.Boolean },
  History: { colors: Schema.Array(Schema.String) },
  Dropper: {},
  Sample: { value: optionalString },
})
type Message = typeof Msg.Type
const Model = Schema.Struct({
  open: Schema.Boolean,
  value: Schema.String,
  original: Schema.String,
  color: HSVA,
  format: Format,
  field: Schema.String,
  text: Schema.String,
  recent: Schema.Boolean,
  history: Schema.Array(Schema.String),
})

// Like Lobe, share only the last nine commits in this page, never persisted.
let history: readonly string[] = []
const Recent = Command.make('ColorHistory', { args: { value: optionalString } }, ({ value }) =>
  Effect.sync(() => {
    if (value) history = [value, ...history.filter((x) => x !== value)].slice(0, 9)
    return Msg.History({ colors: history })
  }),
)
type DropperWindow = Window & {
  EyeDropper?: new () => { open: (options: { signal: AbortSignal }) => Promise<{ sRGBHex: string }> }
}
const Sample = Command.make('SampleColor', {}, () =>
  Effect.tryPromise((signal) => new (window as DropperWindow).EyeDropper!().open({ signal })).pipe(
    Effect.match({
      onSuccess: ({ sRGBHex }) => Msg.Sample({ value: sRGBHex }),
      onFailure: () => Msg.Sample({}),
    }),
  ),
)

const areaValue = (n: number) => clamp(percent(n) / 100)
const TrackArea = Mount.makeStream('ColorArea', {}, (node: HTMLElement) =>
  Stream.callback<Message>((queue) => {
    const controller = new AbortController()
    const track = (event: PointerEvent) => {
      if (event.type === 'pointerdown') node.setPointerCapture(event.pointerId)
      else if (!node.hasPointerCapture(event.pointerId)) return
      const rect = node.getBoundingClientRect()
      Queue.offerUnsafe(
        queue,
        Msg.Area({
          s: areaValue((event.clientX - rect.left) / rect.width),
          v: areaValue(1 - (event.clientY - rect.top) / rect.height),
          complete: event.type === 'pointerup',
        }),
      )
    }
    for (const type of ['pointerdown', 'pointermove', 'pointerup'] as const)
      node.addEventListener(type, track, { signal: controller.signal })
    return Effect.addFinalizer(() => Effect.sync(() => controller.abort()))
  }),
)

function glyph<M>(h: Html.H<M>, path: string, size = 14, strokeWidth = 2) {
  return Icon(h, { icon: [['path', { d: path }]], size: { size, strokeWidth } })
}
const edit = (color: Color, complete = true) => Msg.Edit({ color, complete })

function fields(h: Html.H<Message>, m: typeof Model.Type, alpha: boolean) {
  const c = m.color,
    hex = format(c, alpha).slice(1).toUpperCase()
  const channels = { hex: [hex], rgb: rgb(c), hsl: hsl(c) }
  const kind = m.format
  const field = (value: string | number, i: number) => {
    const label = kind === 'hex' ? 'HEX' : kind[i].toUpperCase()
    const commit = () => {
      if (m.field !== label) return
      if (kind === 'hex') {
        const raw = m.text.trim().replace(/^#/, '')
        return /^(?:[a-f\d]{3}|[a-f\d]{6}|[a-f\d]{8})$/i.test(raw) ? edit(parse(raw, c.h)) : Msg.Reset()
      }
      const number = Number.parseInt(m.text, 10)
      if (Number.isNaN(number)) return Msg.Reset()
      const next = [...channels[kind]]
      next[i] = clamp(number, kind === 'rgb' ? 255 : i === 0 ? 360 : 100)
      if (kind === 'rgb') return edit(fromRgb(next, c.a, c.h))
      const [hue, s, l] = next
      const v = (l + (s / 100) * Math.min(l, 100 - l)) / 100
      return edit(fromRgb(rgb({ h: hue, v, s: v ? 2 * (1 - l / 100 / v) : 0, a: c.a }), c.a, hue))
    }
    return h.label.key(label).children(
      kind === 'hex' ? '#' : null,
      h.input
        .attrs({ 'aria-label': label, title: label })
        .value(m.field === label ? m.text : String(value))
        .on('input', ({ value }) => Msg.Draft({ field: label, text: value }))
        .on('blur', commit)
        .on('keydown', ({ key, composing }) => (key === 'Enter' && !composing ? commit() : undefined), {
          preventDefault: true,
        }),
    )
  }
  return h.div.class('el-color-inputs').children(
    h.select
      .attr('aria-label', 'Colour format')
      .value(kind)
      .on('change', ({ value }) => Msg.Format({ format: value as typeof kind }))
      .children(
        (['hex', 'rgb', 'hsl'] as const).map((k) =>
          h.option.attr('value', k).attr('title', channels[k].join(' ')).children(k.toUpperCase()),
        ),
      ),
    channels[kind].map(field),
    alpha &&
      h.label.class('el-color-alpha').children(
        h.input
          .attrs({ type: 'number', min: '0', max: '100', 'aria-label': 'Alpha' })
          .value(String(percent(c.a)))
          .on('input', ({ value }) => (value ? edit({ ...c, a: clamp(Number(value) / 100) }) : undefined)),
        '%',
      ),
  )
}

function panel(h: Html.H<Message>, m: typeof Model.Type, p: ColorPickerProps) {
  const c = m.color,
    opaque = format(c),
    hex = format(c, p.alpha),
    hue = `hsl(${c.h} 100% 50%)`
  const presets = p.presets ?? [],
    recent = p.recent === false ? [] : m.history
  const showRecent = recent.length > 0 && (m.recent || !presets.length)
  const colors = showRecent ? recent : presets,
    label = showRecent ? 'Recent' : 'Presets'
  const slider = (alpha: boolean) => {
    const name = alpha ? 'Alpha' : 'Hue'
    const change = (value: number | readonly number[], complete: boolean) =>
      edit(alpha ? { ...c, a: Number(value) / 100 } : { ...c, h: Number(value) }, complete)
    return Slider(h, {
      key: name,
      props: { min: 0, max: alpha ? 100 : 360, value: alpha ? percent(c.a) : c.h },
      onEmit: { Moved: ({ value }) => change(value, false), Committed: ({ value }) => change(value, true) },
      view: (s) =>
        s.root(h.div).children(
          s.control(h.div.class('el-color-control')).children(
            s
              .track(
                h.div.class(alpha ? 'el-color-opacity' : 'el-color-hue').attr('style', `--opaque:${opaque}`),
              )
              .children(
                s.thumb({
                  element: h.div.class('el-color-thumb').style({ background: alpha ? hex : hue }),
                  input: h.input.attr('aria-label', name),
                }),
              ),
          ),
        ),
    })
  }
  return h.div.class('el-color-panel').children(
    h.div
      .class('el-color-area')
      .attrs({
        role: 'slider',
        tabindex: '0',
        'aria-label': 'Saturation and brightness',
        'aria-valuemin': '0',
        'aria-valuemax': '100',
        'aria-valuenow': String(percent(c.s)),
        'aria-valuetext': `Saturation ${percent(c.s)}%, brightness ${percent(c.v)}%`,
        style: `--hue:${hue}`,
      })
      .onMount(TrackArea())
      .on(
        'keydown',
        ({ key, shift }) => {
          const d = shift ? 0.1 : 0.01
          const moves: Record<string, number[]> = {
            ArrowDown: [0, -d],
            ArrowUp: [0, d],
            ArrowLeft: [-d, 0],
            ArrowRight: [d, 0],
          }
          const move = moves[key]
          return move ? edit({ ...c, s: areaValue(c.s + move[0]), v: areaValue(c.v + move[1]) }) : undefined
        },
        { preventDefault: true },
      )
      .children(
        h.span
          .class('el-color-thumb')
          .style({ left: `${100 * c.s}%`, top: `${100 * (1 - c.v)}%`, background: opaque }),
      ),
    h.div.class('el-color-controls').children(
      typeof window !== 'undefined' &&
        'EyeDropper' in window &&
        h.button
          .class('el-color-dropper')
          .attrs({ type: 'button', 'aria-label': 'Pick from screen' })
          .on('click', Msg.Dropper())
          .children(glyph(h, 'm2 22 2-5L14 7l3 3L7 20z M12 5l7 7 M15 8l5-5a2 2 0 0 1 3 3l-5 5')),
      h.div.class('el-color-sliders').children(slider(false), p.alpha && slider(true)),
      h.div.class('el-color-compare').children(
        h.button
          .attrs({
            type: 'button',
            'aria-label': 'Restore original colour',
            title: 'Restore original colour',
          })
          .style({ backgroundColor: m.original })
          .on('click', edit(parse(m.original, c.h))),
        h.span.style({ background: hex }),
      ),
    ),
    fields(h, m, !!p.alpha),
    colors.length > 0 &&
      h.div.class('el-color-section').children(
        presets.length && recent.length
          ? h.div.attrs({ role: 'tablist', 'aria-label': 'Swatches' }).children(
              ['Presets', 'Recent'].map((name) =>
                h.button
                  .attrs({ type: 'button', role: 'tab', 'aria-selected': name === label ? 'true' : 'false' })
                  .on('click', Msg.Tab({ recent: name === 'Recent' }))
                  .children(name),
              ),
            )
          : h.span.children(label),
        h.div.attrs({ role: 'group', 'aria-label': label }).children(
          colors.map((color) =>
            h.button
              .attrs({
                type: 'button',
                'aria-label': color,
                'aria-pressed': [hex, opaque].includes(color.toLowerCase()) ? 'true' : 'false',
              })
              .style({ color })
              .on('click', edit(parse(color, c.h)))
              .children(h.span.style({ backgroundColor: color })),
          ),
        ),
      ),
  )
}

export const ColorPicker = Html.component({
  name: 'ColorPicker',
  props: PickerProps,
  model: Model,
  message: Msg,
  events: Events,
  slots: ['trigger'],
}).make({
  init: ({ props }) => {
    const value = props.value ?? props.defaultValue ?? '#000000'
    return {
      value,
      original: value,
      color: parse(value),
      open: false,
      format: props.defaultFormat ?? 'hex',
      field: '',
      text: '',
      recent: false,
      history: [],
    }
  },
  onPropsChange: (p, prev) =>
    p.value !== prev.value || p.alpha !== prev.alpha || p.disabled !== prev.disabled ? Msg.Sync() : undefined,
  update: ($, msg) => {
    const m = $.model,
      p = $.props,
      value = p.value ?? m.value
    switch (msg._tag) {
      case 'Sync':
        return $.evolve({
          open: m.open && !p.disabled,
          color: format(m.color, p.alpha) === value.toLowerCase() ? m.color : parse(value, m.color.h),
          field: '',
        })
      case 'Open': {
        const next = $.evolve({ open: msg.open, original: value, recent: false, field: '' })
        return msg.open && p.recent !== false ? next.run(Recent.make({})) : next
      }
      case 'History':
        return $.evolve({ history: msg.colors })
      case 'Tab':
        return $.evolve({ recent: msg.recent })
      case 'Format':
        return $.evolve({ format: msg.format, field: '' })
      case 'Draft':
        return $.evolve({ field: msg.field, text: msg.text })
      case 'Reset':
        return $.evolve({ field: '' })
      case 'Dropper':
        return $.run(Sample.make())
      case 'Sample':
      case 'Area':
      case 'Edit': {
        if (!m.open || p.disabled) return m
        let color: Color
        if (msg._tag === 'Sample') {
          if (!msg.value) return m
          color = { ...parse(msg.value, m.color.h), a: m.color.a }
        } else if (msg._tag === 'Area') color = { ...m.color, s: msg.s, v: msg.v }
        else color = msg.color
        const hex = format(color, p.alpha)
        const next = $.evolve({ color, value: hex, field: '' })
        const changed = value === hex ? next : next.emit(Events.Changed({ value: hex }))
        if (msg._tag !== 'Sample' && !msg.complete) return changed
        const done = changed.emit(Events.Completed({ value: hex }))
        return p.recent === false ? done : done.run(Recent.make({ value: hex }))
      }
    }
  },
  view: (h, m) => {
    const p = h.props,
      value = p.value ?? m.value,
      variant = p.trigger ?? (p.showText ? 'field' : 'swatch'),
      size = p.size ?? 'middle'
    const trigger = h.button.class(Html.classNames(!p.custom && 'el-color-trigger', p.className)).attrs({
      type: 'button',
      'aria-label': p.ariaLabel ?? 'Pick colour',
      title: p.ariaLabel,
      'aria-pressed': p.pressed ? 'true' : undefined,
      'data-trigger': variant,
      'data-size': size,
      style: p.style,
    })
    return Popover(h, {
      props: { open: m.open, align: 'start', side: 'bottom', sideOffset: 6 },
      onEmit: {
        RequestedOpen: () => Msg.Open({ open: true }),
        RequestedClose: () => Msg.Open({ open: false }),
        Settled: () => undefined,
      },
      view: (pop) =>
        h.span
          .class('el-color-root')
          .children(
            pop
              .trigger({ element: trigger, disabled: p.disabled })
              .children(
                p.custom
                  ? h.slots.trigger
                  : [
                      h.span
                        .class('el-color-tile')
                        .children(h.span.style({ backgroundColor: value || 'transparent' }), !value && h.i),
                      variant !== 'swatch' &&
                        h.span.children(value ? value.slice(0, 7).toUpperCase() : 'No colour'),
                      variant !== 'swatch' &&
                        !!value &&
                        p.alpha &&
                        h.span.class('el-color-percent').children(`${percent(m.color.a)}%`),
                      variant === 'field' && glyph(h, 'm6 9 6 6 6-6'),
                    ],
              ),
            pop
              .portal(h.div)
              ?.children(
                pop
                  .positioner(h.div)
                  .children(
                    pop
                      .popup(h.div.class('el-color-popup').attr('aria-label', 'Pick colour'))
                      .children(panel(h, m, p)),
                  ),
              ),
          ),
    })
  },
})

const SwatchProps = Schema.Struct({
  ...common,
  colors: Schema.Array(
    Schema.Struct({
      color: Schema.String,
      title: optionalString,
      key: Schema.optional(Schema.Union([Schema.Number, Schema.String])),
    }),
  ),
  size: Schema.optional(Schema.Number),
  shape: Schema.optional(Schema.Literals(['circle', 'square'])),
  enableColorPicker: flag,
  enableColorSwatches: flag,
  texts: Schema.optional(Schema.Struct({ custom: optionalString })),
  customPicker: flag,
})
export type ColorSwatchesProps = typeof SwatchProps.Type
const Pick = UiSchema.TaggedEnum({ Picked: { value: optionalString } })
const primary = 'var(--lobe-color-primary)'
const readable = (color: string) =>
  `color-mix(in srgb, oklch(from ${color} clamp(0, (l - 0.62) * -1000, 1) 0 h / 1) 33%, transparent)`
export const ColorSwatches = Html.component({
  name: 'ColorSwatches',
  props: SwatchProps,
  model: Schema.Struct({ value: optionalString }),
  message: Pick,
  events: Pick,
  slots: ['picker'],
}).make({
  init: ({ props }) => ({ value: props.value ?? props.defaultValue }),
  update: ($, msg) =>
    ($.props.value ?? $.model.value) === msg.value ? $.model : $.evolve({ value: msg.value }).emit(msg),
  view: (h, m) => {
    const p = h.props,
      active = p.value ?? m.value,
      standalone = p.enableColorSwatches === false,
      size = p.size ?? 24
    const custom =
      active && active !== primary && !p.colors.some((x) => x.color === active) ? active : undefined
    const check = glyph(h, 'M20 6 9 17l-5-5', 14, 4)
    const picker = (chip: boolean) => {
      const color = standalone ? active : chip ? custom : undefined
      const trigger = View.build(h.span.style({ display: 'contents' }), [
        !standalone && chip && check,
        !standalone &&
          (chip
            ? glyph(h, 'M3 21l5-1L21 7l-4-4L4 16z M14 6l4 4', 12, 3)
            : glyph(h, 'M12 5v14M5 12h14', 12, 3)),
      ])
      return ColorPicker(h, {
        key: chip ? 'edit' : 'add',
        props: {
          custom: true,
          ariaLabel: chip ? custom : p.texts?.custom || 'Custom',
          value: custom,
          pressed: chip || undefined,
          className: 'el-color-dot ' + (standalone ? '' : chip ? 'el-color-edit' : 'el-color-add'),
          style:
            color && !color.includes(';') ? `background-color:${color};color:${readable(color)}` : undefined,
          presets: standalone ? p.colors.map((x) => x.color) : undefined,
        },
        slots: { trigger },
        onEmit: { Changed: () => undefined, Completed: ({ value }) => Pick.Picked({ value }) },
      })
    }
    return h.div
      .class(Html.classNames('el-color-swatches', p.className))
      .attrs({
        'data-shape': p.shape ?? 'circle',
        'data-size': String(size),
        style: `--color-swatches-size:${size}px;${p.style ?? ''}`,
      })
      .children(
        !standalone &&
          p.colors.map((item, i) => {
            const color = item.color || primary,
              selected = (!active && !item.color) || active === color
            const clear = !color.startsWith('var(') && parse(color).a === 0
            return h.button
              .key(String(item.key ?? i))
              .class('el-color-dot')
              .attrs({
                type: 'button',
                title: item.title,
                'aria-label': item.title || item.color || 'Default',
                'aria-pressed': selected ? 'true' : 'false',
                'data-clear': clear ? '' : undefined,
              })
              .style({ backgroundColor: clear ? 'transparent' : color, color: readable(color) })
              .on('click', Pick.Picked({ value: item.color || undefined }))
              .children(selected && check)
          }),
        p.enableColorPicker &&
          (p.customPicker
            ? h.slots.picker
            : [
                !standalone && h.span.class('el-color-divider').attr('aria-hidden', 'true'),
                !standalone && !!custom && picker(true),
                picker(false),
              ]),
      )
  },
})
