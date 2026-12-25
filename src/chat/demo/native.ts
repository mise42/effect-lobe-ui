import { Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import {
  BackBottom,
  Button,
  ChatActionsBar,
  ChatItem,
  ChatList,
  EditableMessageList,
  MessageModal,
  Thinking,
  TokenTag,
  ToolCall,
} from 'effect-lobe-ui'
import 'effect-lobe-ui/style.css'
import { launch } from '../../../demo/launch'
import { answer, assistant, errorText, fewShot, messages, question, time, tokens, user } from './samples'

const Bubble = Html.component({ name: 'ChatBubbleDemo', model: Schema.Struct({}), message: Schema.Never }).make({
  init: () => ({}),
  update: () => ({}),
  view: (h) =>
    h.div.class('stack').children(
      ChatItem(h, { showTitle: true, avatar: assistant, message: answer, time, actions: ChatActionsBar(h) }),
      ChatItem(h, { avatar: user, message: question, placement: 'right', primary: true, time }),
    ),
})
const Docs = Html.component({ name: 'ChatDocsDemo', model: Schema.Struct({}), message: Schema.Never }).make({
  init: () => ({}),
  update: () => ({}),
  view: (h) =>
    h.div(
      ChatItem(h, { showTitle: true, avatar: assistant, message: answer, time, variant: 'docs', actions: ChatActionsBar(h) }),
    ),
})
const States = Html.component({ name: 'ChatStatesDemo', model: Schema.Struct({}), message: Schema.Never }).make({
  init: () => ({}),
  update: () => ({}),
  view: (h) =>
    h.div.class('stack').children(
      ChatItem(h, { loading: true, avatar: assistant }),
      ChatItem(h, { avatar: assistant, error: { title: errorText.title }, errorMessage: errorText.detail }),
    ),
})
const Tokens = Html.component({ name: 'ChatTokenDemo', model: Schema.Struct({}), message: Schema.Never }).make({
  init: () => ({}),
  update: () => ({}),
  view: (h) =>
    h.div.style({ display: 'flex', gap: '12px' }).children(tokens.map((t) => TokenTag(h, { ...t, showInfo: true }))),
})

const EditMessage = UiSchema.TaggedEnum({ Editing: { on: Schema.Boolean }, Changed: { value: Schema.String } })
const Editing = Html.component({
  name: 'ChatEditingDemo',
  model: Schema.Struct({ editing: Schema.Boolean, value: Schema.String }),
  message: EditMessage,
}).make({
  init: () => ({ editing: false, value: question }),
  update: {
    Editing: ($, { on }) => $.evolve({ editing: on }),
    Changed: ($, { value }) => $.evolve({ value }),
  },
  view: (h, m) =>
    h.div(
      Button(h, { label: 'Edit', onPress: EditMessage.Editing({ on: true }) }),
      ChatItem(h, {
        key: 'editing',
        avatar: user,
        editing: m.editing,
        message: m.value,
        placement: 'right',
        primary: true,
        onChange: (value) => EditMessage.Changed({ value }),
        onEditingChange: (on) => EditMessage.Editing({ on }),
      }),
      h.output(m.value),
    ),
})

const Message = Schema.Struct({
  id: Schema.String,
  role: Schema.String,
  content: Schema.String,
  meta: Schema.Struct({ avatar: Schema.String, title: Schema.String, backgroundColor: Schema.optional(Schema.String) }),
  createAt: Schema.Number,
  updateAt: Schema.Number,
})
const ListMessage = UiSchema.TaggedEnum({
  Editing: { id: Schema.String, on: Schema.Boolean },
  Changed: { id: Schema.String, content: Schema.String },
  Action: { key: Schema.String, id: Schema.String },
})
const List = Html.component({
  name: 'ChatListDemo',
  model: Schema.Struct({ data: Schema.Array(Message), editingId: Schema.NullOr(Schema.String), log: Schema.String }),
  message: ListMessage,
}).make({
  init: () => ({ data: messages.map((m) => ({ ...m, meta: { ...m.meta } })), editingId: null, log: '' }),
  update: {
    Editing: ($, { id, on }) => $.evolve({ editingId: on ? id : null }),
    Changed: ($, { id, content }) => $.evolve({ data: $.model.data.map((m) => (m.id === id ? { ...m, content } : m)) }),
    Action: ($, { key, id }) => $.evolve({ log: `${key} · ${id}` }),
  },
  view: (h, m) =>
    h.div(
      ChatList(h, {
        data: m.data,
        loadingId: 'a2',
        enableHistoryCount: true,
        historyCount: 3,
        editingId: m.editingId,
        onEditingChange: (id, on) => ListMessage.Editing({ id, on }),
        onMessageChange: (id, content) => ListMessage.Changed({ id, content }),
        onActionsClick: ({ key }, message) => ListMessage.Action({ key, id: message.id }),
      }),
      h.output(m.log),
    ),
})

const FewShot = Html.component({ name: 'ChatFewShotDemo', model: Schema.String, message: Schema.String }).make({
  init: () => '',
  update: (_, log) => log,
  view: (h, log) =>
    h.div(
      EditableMessageList(h, {
        dataSources: fewShot,
        onChange: (list) => list.map((x) => `${x.role}:${x.content}`).join(' | '),
      }),
      h.output(log),
    ),
})

const ModalMessage = UiSchema.TaggedEnum({ Open: { open: Schema.Boolean }, Changed: { value: Schema.String } })
const ModalDemo = Html.component({
  name: 'ChatModalDemo',
  model: Schema.Struct({ open: Schema.Boolean, value: Schema.String }),
  message: ModalMessage,
}).make({
  init: () => ({ open: false, value: answer }),
  update: {
    Open: ($, { open }) => $.evolve({ open }),
    Changed: ($, { value }) => $.evolve({ value }),
  },
  view: (h, m) =>
    h.div(
      Button(h, { label: 'Open message', onPress: ModalMessage.Open({ open: true }) }),
      MessageModal(h, {
        open: m.open,
        value: m.value,
        text: { title: 'Message' },
        onChange: (value) => ModalMessage.Changed({ value }),
        onOpenChange: (open) => ModalMessage.Open({ open }),
      }),
      h.output(m.value.split('\n')[0]),
    ),
})

// ---------------------------------------------------------------------------
// An agent turn: reasoning above the answer, a tool call inside the bubble, a streamed reply.
// ---------------------------------------------------------------------------

const args = JSON.stringify({ query: 'trail conditions north', region: 'north', date: 'tomorrow' })
// What the model sends, one entry per Next press.
const script = [
  { thinking: 'The user wants a hike plan. ' },
  { thinking: 'The user wants a hike plan. I should check the trail conditions first.' },
  { tool: 'streaming', args: args.slice(0, 40) },
  { tool: 'running', args },
  { tool: 'success', result: JSON.stringify({ north: 'open', south: 'closed' }) },
  { answer: 'The **north trail** is open. ' },
  { answer: 'The **north trail** is open. Leave at 07:30 and carry 2 L of water.' },
  { done: true },
] as const
type Turn = {
  thinking: string
  tool: 'none' | 'streaming' | 'running' | 'success'
  args: string
  result: string
  answer: string
  done: boolean
}
const turnAt = (step: number): Turn =>
  script.slice(0, step).reduce<Turn>(
    (t, s) => ({
      thinking: 'thinking' in s ? s.thinking : t.thinking,
      tool: 'tool' in s ? s.tool : t.tool,
      args: 'args' in s ? s.args : t.args,
      result: 'result' in s ? s.result : t.result,
      answer: 'answer' in s ? s.answer : t.answer,
      done: 'done' in s,
    }),
    { thinking: '', tool: 'none', args: '', result: '', answer: '', done: false },
  )

const AgentMessage = UiSchema.TaggedEnum({
  Next: {},
  Reset: {},
  Thinking: { open: Schema.Boolean },
  Tool: { open: Schema.Boolean },
  Action: { key: Schema.String },
})
const Agent = Html.component({
  name: 'ChatAgentDemo',
  model: Schema.Struct({
    step: Schema.Number,
    run: Schema.Number,
    thinkingOpen: Schema.Boolean,
    toolOpen: Schema.Boolean,
    log: Schema.String,
  }),
  message: AgentMessage,
}).make({
  init: () => ({ step: 0, run: 0, thinkingOpen: true, toolOpen: true, log: '' }),
  update: {
    Next: ($) => $.evolve({ step: Math.min(script.length, $.model.step + 1) }),
    Reset: ($) => $.evolve({ step: 0, run: $.model.run + 1, thinkingOpen: true, toolOpen: true, log: '' }),
    Thinking: ($, { open }) => $.evolve({ thinkingOpen: open }),
    Tool: ($, { open }) => $.evolve({ toolOpen: open }),
    Action: ($, { key }) => $.evolve({ log: key }),
  },
  view: (h, m) => {
    const turn = turnAt(m.step)
    const run = `run-${m.run}`
    const reasoning =
      turn.thinking &&
      Thinking(h, {
        key: `${run}-thinking`,
        content: turn.thinking,
        thinking: turn.tool === 'none',
        duration: turn.tool === 'none' ? undefined : 2400,
        showLatestLine: true,
        animated: true,
        open: m.thinkingOpen,
        onOpenChange: (open) => AgentMessage.Thinking({ open }),
      })
    const tool =
      turn.tool !== 'none' &&
      ToolCall(h, {
        id: `${run}-search`,
        name: 'search_trails',
        status: turn.tool,
        arguments: turn.args,
        result: turn.result || undefined,
        open: m.toolOpen,
        onOpenChange: (open) => AgentMessage.Tool({ open }),
      })
    return h.div(
      h.div
        .class('controls')
        .children(
          Button(h, {
            label: turn.done ? 'Done' : `Next (${m.step}/${script.length})`,
            disabled: turn.done,
            onPress: AgentMessage.Next(),
          }),
          Button(h, { label: 'Reset', onPress: AgentMessage.Reset() }),
        ),
      h.div
        .class('frame')
        .children(
          h.div
            .class('scroller')
            .attr('id', 'agent-scroll')
            .children(
              ChatItem(h, { avatar: user, message: question, placement: 'right', primary: true, time }),
              ChatItem(h, {
                key: `${run}-answer`,
                showTitle: true,
                avatar: assistant,
                time,
                loading: !turn.done,
                message: turn.answer,
                markdownProps: { animated: true },
                aboveMessage: reasoning,
                messageExtra: tool,
                actions: turn.done && ChatActionsBar(h, { onActionClick: (key) => AgentMessage.Action({ key }) }),
              }),
            ),
          BackBottom(h, { target: 'agent-scroll', visibilityHeight: 40 }),
        ),
      h.output(m.log),
    )
  },
})

const at = (id: string) => document.querySelector(`#${id} .effect`)!

export function mount() {
  launch(import.meta.hot, [
    BrowserHost.mount(Bubble, {}, at('bubble')),
    BrowserHost.mount(Docs, {}, at('docs')),
    BrowserHost.mount(States, {}, at('states')),
    BrowserHost.mount(Editing, {}, at('editing')),
    BrowserHost.mount(List, {}, at('list')),
    BrowserHost.mount(Tokens, {}, at('token')),
    BrowserHost.mount(FewShot, {}, at('few-shot')),
    BrowserHost.mount(ModalDemo, {}, at('modal')),
    BrowserHost.mount(Agent, {}, document.querySelector('#agent')!),
  ])
  if (import.meta.hot) import.meta.hot.accept((next) => next?.mount())
}
