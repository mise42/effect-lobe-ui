import { Schema } from 'effect'
import { UiSchema, type View } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { Button, Icon, Input, InputPassword, Segmented, type IconNode } from 'effect-lobe-ui'
import { launch } from '../../../demo/launch'
import type { RowName } from './controls-main'

// Lucide 1.94 icon data (ISC), the same shapes lucide-react draws on the reference side.
const icons = {
  plus: [
    ['path', { d: 'M5 12h14' }],
    ['path', { d: 'M12 5v14' }],
  ],
  search: [
    ['path', { d: 'm21 21-4.34-4.34' }],
    ['circle', { cx: '11', cy: '11', r: '8' }],
  ],
  chevronDown: [['path', { d: 'm6 9 6 6 6-6' }]],
  pencil: [
    [
      'path',
      {
        d: 'M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z',
      },
    ],
    ['path', { d: 'm15 5 4 4' }],
  ],
  trash: [
    ['path', { d: 'M10 11v6' }],
    ['path', { d: 'M14 11v6' }],
    ['path', { d: 'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6' }],
    ['path', { d: 'M3 6h18' }],
    ['path', { d: 'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2' }],
  ],
} satisfies Record<string, IconNode>

const Message = UiSchema.TaggedEnum({
  Toggled: {},
  Pressed: {},
  SetOn: { on: Schema.Boolean },
  Edited: { value: Schema.String },
  Picked: { value: Schema.String },
})
type Msg = typeof Message.Type
type H = Html.H<Msg>
const Model = Schema.Struct({
  on: Schema.Boolean,
  count: Schema.Number,
  text: Schema.String,
  pick: Schema.String,
})
type Model = typeof Model.Type

const samples: Record<RowName, { init: Partial<Model>; view: (h: H, m: Model) => View.Content<Msg> }> = {
  loading: {
    init: { on: true },
    view: (h, m) =>
      h.form
        .class('controls-row')
        .on('submit', Message.Pressed(), { preventDefault: 'always' })
        .children(
          Button(h, { label: '切换加载', onPress: Message.Toggled() }),
          Button(h, {
            label: '保存',
            variant: 'primary',
            loading: m.on,
            htmlType: 'submit',
          }),
          Button(h, {
            label: '删除',
            danger: true,
            icon: icons.trash,
            loading: m.on,
          }),
          h.output.class('controls-out').children(`已保存 ${m.count} 次`),
        ),
  },
  icon: {
    init: {},
    view: (h) =>
      h.div.class('controls-row').children(
        Button(h, {
          label: '新建',
          variant: 'primary',
          icon: icons.plus,
        }),
        Button(h, { label: '编辑', icon: Icon(h, { icon: icons.pencil, size: 'small' }) }),
        Button(h, { label: '', icon: icons.pencil }).attr('aria-label', '修改'),
      ),
  },
  danger: {
    init: {},
    view: (h) =>
      h.div
        .class('controls-row')
        .children(
          Button(h, { label: '清除', danger: true }),
          Button(h, { label: '确认', variant: 'primary', danger: true }),
          Button(h, { label: '移除', variant: 'text', danger: true }),
          Button(h, { label: '禁用', danger: true, disabled: true }),
        ),
  },
  collapse: {
    init: {},
    view: (h, m) =>
      h.div.class('controls-collapse').children(
        Button(h, {
          label: '更多选项',
          variant: 'text',
          block: true,
          icon: icons.chevronDown,
          iconPosition: 'end',
          onPress: Message.Toggled(),
        }).attr('aria-expanded', m.on ? 'true' : 'false'),
        m.on ? h.div.class('controls-panel').children('这里是展开的内容。') : null,
      ),
  },
  links: {
    init: {},
    view: (h, m) =>
      h.div
        .class('controls-row')
        .children(
          Button(h, {
            label: '下载',
            size: 'small',
            href: 'data:text/plain,example',
            download: 'example.txt',
          }),
          Button(h, {
            label: '预览',
            size: 'large',
            anchor: h.a.attr('href', '#preview').on('click', Message.Pressed(), { preventDefault: 'always' }),
          }),
          Button(h, { label: '等待', href: '#wait', loading: true, onPress: Message.Pressed() }),
          Button(h, { label: '禁用', href: '#disabled', disabled: true }),
          h.output.class('controls-out').children(String(m.count)),
        ),
  },
  rich: {
    init: {},
    view: (h, m) =>
      h.div.class('controls-row').children(
        Button(h, {
          variant: 'link',
          label: [h.strong.children('相册'), h.span.children('12 张')],
          onPress: Message.Pressed(),
        }),
        Button(h, { label: h.span.children('回收站'), variant: 'link', danger: true, href: '#trash' }),
        h.output.class('controls-out').children(String(m.count)),
      ),
  },
  compact: {
    init: { text: '示例' },
    view: (h, m) =>
      h.div.class('controls-stack').children(
        Input(h, {
          size: 'small',
          label: '关键词',
          allowClear: true,
          value: m.text,
          suffix: h.span.children(m.on ? '输入中' : `${m.text.length} 字`),
          onCompositionStart: () => Message.SetOn({ on: true }),
          onCompositionEnd: () => Message.SetOn({ on: false }),
          onClear: Message.Pressed(),
          onUpdate: Message.Edited,
        }),
        h.output.class('controls-out').children(`已清空 ${m.count} 次`),
      ),
  },
  password: {
    init: {},
    view: (h, m) =>
      InputPassword(h, {
        label: '密码',
        placeholder: '请输入密码',
        value: m.text,
        visible: m.on,
        visibilityToggleLabels: { show: '显示密码', hide: '隐藏密码' },
        onVisibleChange: (on) => Message.SetOn({ on }),
        onUpdate: Message.Edited,
      }).style({ maxWidth: '320px' }),
  },
  search: {
    init: {},
    view: (h, m) =>
      Input(h, {
        size: 'large',
        prefix: icons.search,
        inputAttrs: { 'aria-label': '搜索', autocomplete: 'off', 'data-field': 'search' },
        placeholder: '输入关键词',
        value: m.text,
        onUpdate: ({ value }) => Message.Edited({ value }),
      }).style({ maxWidth: '320px' }),
  },
  submit: {
    init: { text: '80' },
    view: (h, m) =>
      h.form
        .class('controls-stack')
        .on('submit', Message.Pressed(), { preventDefault: 'always' })
        .children(
          h.label.attr('for', 'native-qty').children('数值（0–100）'),
          Input(h, {
            id: 'native-qty',
            inputAttrs: { name: 'quantity', required: '' },
            variant: 'outlined',
            type: 'number',
            min: 0,
            max: 100,
            value: m.text,
            onUpdate: ({ value }) => Message.Edited({ value }),
          }),
          h.div.class('controls-row').children(
            Button(h, {
              label: '提交',
              variant: 'primary',
              htmlType: 'submit',
            }),
            h.output.class('controls-out').children(`已提交 ${m.count} 次`),
          ),
        ),
  },
  segmented: {
    init: { pick: 'preview' },
    view: (h, m) =>
      h.div.class('controls-stack').children(
        Segmented(h, {
          block: true,
          label: '模式',
          value: m.pick,
          options: [
            { label: '预览', value: 'preview' },
            { label: '编辑', value: 'edit' },
            { label: '禁用', value: 'disabled', disabled: true },
          ],
          onChange: (value) => Message.Picked({ value }),
        }),
        m.pick === 'edit'
          ? Input(h, {
              id: 'native-edit-to',
              label: '标题',
              variant: 'filled',
              placeholder: '输入标题',
              maxLength: 500,
              value: m.text,
              onUpdate: ({ value }) => Message.Edited({ value }),
            })
          : null,
      ),
  },
}

const row = (name: RowName) =>
  Html.component({
    name: `Controls-${name}`,
    model: Model,
    message: Message,
  }).make({
    init: () => ({
      on: false,
      count: 0,
      text: '',
      pick: '',
      ...samples[name].init,
    }),
    update: {
      Toggled: ($) => $.evolve({ on: !$.model.on }),
      SetOn: ($, { on }) => $.evolve({ on }),
      Pressed: ($) => $.evolve({ count: $.model.count + 1 }),
      Edited: ($, { value }) => $.evolve({ text: value }),
      Picked: ($, { value }) => $.evolve({ pick: value }),
    },
    view: (h, model) => samples[name].view(h, model),
  })

export function mount(names: readonly RowName[]) {
  const layers = names.map((name) =>
    BrowserHost.mount(row(name), {}, document.querySelector(`#${name} .effect`)!),
  )
  launch(import.meta.hot, layers)
  if (import.meta.hot) import.meta.hot.accept((next) => next?.mount(names))
}
