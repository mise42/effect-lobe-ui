import { Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import {
  ActionIcon,
  BackBottom,
  ChatHeader,
  ChatHeaderTitle,
  ChatInputActionBar,
  ChatInputArea,
  ChatSendButton,
  Tag,
  TokenTag,
  type IconNode,
} from 'effect-lobe-ui'
import 'effect-lobe-ui/style.css'
import { launch } from '../../../demo/launch'
import { lines, placeholder } from './samples'

// Lucide 1.94 (ISC): Settings, Paperclip, Globe.
const settings: IconNode = [
  [
    'path',
    {
      d: 'M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915',
    },
  ],
  ['circle', { cx: 12, cy: 12, r: 3 }],
]
const clip: IconNode = [
  [
    'path',
    {
      d: 'm16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551',
    },
  ],
]
const globe: IconNode = [
  ['circle', { cx: 12, cy: 12, r: 10 }],
  ['path', { d: 'M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20' }],
  ['path', { d: 'M2 12h20' }],
]

const HeaderDemo = Html.component({
  name: 'ChatHeaderDemo',
  model: Schema.Number,
  message: Schema.Literal('Back'),
}).make({
  init: () => 0,
  update: ($) => $.model + 1,
  view: (h, n) =>
    h.div(
      h.div.class('header-stage').children(
        ChatHeader(h, {
          showBackButton: true,
          onBackClick: 'Back',
          left: ChatHeaderTitle(h, {
            title: 'Atlas',
            desc: 'Plans hikes and checks the weather',
            tag: Tag(h, { label: 'gpt-4o', size: 'small' }),
          }),
          right: ActionIcon(h, {
            icon: settings,
            label: 'Settings',
            title: 'Settings',
          }),
        }),
      ),
      h.output(`back × ${n}`),
    ),
})

const InputMessage = UiSchema.TaggedEnum({
  Input: { value: Schema.String },
  Send: {},
  Stop: {},
  Expand: { expand: Schema.Boolean },
})
const Model = Schema.Struct({
  value: Schema.String,
  sent: Schema.Array(Schema.String),
  loading: Schema.Boolean,
  expand: Schema.Boolean,
})

const send = (m: typeof Model.Type) =>
  m.value.trim()
    ? {
        ...m,
        value: '',
        sent: [...m.sent, m.value],
        loading: true,
        expand: false,
      }
    : m

function inputDemo(name: string, expand: boolean) {
  return Html.component({ name, model: Model, message: InputMessage }).make({
    init: () => ({ value: '', sent: [], loading: false, expand }),
    update: {
      Input: ($, { value }) => $.evolve({ value }),
      Send: ($) => send($.model),
      Stop: ($) => $.evolve({ loading: false }),
      Expand: ($, { expand }) => $.evolve({ expand }),
    },
    view: (h, m) => {
      const tools = ChatInputActionBar(h, {
        leftAddons: [
          ActionIcon(h, {
            icon: clip,
            label: 'Attach',
            title: 'Attach',
            size: 'small',
          }),
          ActionIcon(h, {
            icon: globe,
            label: 'Search the web',
            title: 'Search the web',
            size: 'small',
          }),
        ],
        rightAddons: TokenTag(h, {
          value: 1200,
          maxValue: 8000,
          showInfo: true,
        }),
      })
      return h.div(
        expand &&
          h.button
            .attr('type', 'button')
            .on('click', InputMessage.Expand({ expand: !m.expand }))
            .children(m.expand ? 'Collapse' : 'Expand'),
        h.div.class(expand ? 'stage short' : 'stage').children(
          ChatInputArea(h, {
            key: name,
            expand: m.expand,
            value: m.value,
            loading: m.loading,
            placeholder,
            onInput: (value) => InputMessage.Input({ value }),
            onSend: InputMessage.Send(),
            heights: { inputHeight: 180, minHeight: 140, maxHeight: 260 },
            topAddons: tools,
            bottomAddons: ChatSendButton(h, {
              loading: m.loading,
              onSend: InputMessage.Send(),
              onStop: InputMessage.Stop(),
            }),
          }),
        ),
        h.output(m.sent.join(' | ')),
      )
    },
  })
}
const Panel = inputDemo('ChatInputPanelDemo', false)
const Expanded = inputDemo('ChatInputExpandedDemo', true)

const SendDemo = Html.component({
  name: 'ChatSendDemo',
  model: Schema.String,
  message: Schema.String,
}).make({
  init: () => '',
  update: (_, m) => m,
  view: (h, log) =>
    h.div(
      ChatSendButton(h, {
        onSend: 'send',
        texts: { send: 'Send', warp: 'New line' },
      }),
      ChatSendButton(h, { loading: true, onStop: 'stop' }),
      h.output(log),
    ),
})

const Back = Html.component({
  name: 'BackBottomDemo',
  model: Schema.Number,
  message: Schema.Literal('Clicked'),
}).make({
  init: () => 0,
  update: ($) => $.model + 1,
  view: (h, n) =>
    h.div(
      h.div.class('scroll-frame').children(
        h.div
          .class('scroller')
          .attr('id', 'back-scroll')
          .children(lines.map((line) => h.p(line))),
        BackBottom(h, {
          target: 'back-scroll',
          visibilityHeight: 100,
          onClick: 'Clicked',
        }),
      ),
      h.output(`clicked × ${n}`),
    ),
})

const at = (id: string) => document.querySelector(`#${id} .effect`)!

export function mount() {
  launch(import.meta.hot, [
    BrowserHost.mount(HeaderDemo, {}, at('header')),
    BrowserHost.mount(Panel, {}, at('panel')),
    BrowserHost.mount(Expanded, {}, at('expand')),
    BrowserHost.mount(SendDemo, {}, at('send')),
    BrowserHost.mount(Back, {}, at('back')),
  ])
  if (import.meta.hot) import.meta.hot.accept((next) => next?.mount())
}
