import { Schema } from 'effect'
import { UiSchema, type View } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { Thinking, ToolCall, type ToolCallStatus } from 'effect-lobe-ui'
import 'effect-lobe-ui/style.css'
import { launch } from '../../../demo/launch'
import {
  errorText,
  readArgs,
  reasoning,
  reasoningDone,
  rejectedReason,
  searchArgs,
  searchResult,
  shellArgs,
  streamingArgs,
} from './samples'

const Message = UiSchema.TaggedEnum({
  Open: { id: Schema.String, open: Schema.Boolean },
  Debug: { id: Schema.String, on: Schema.Boolean },
  Custom: { id: Schema.String, show: Schema.Boolean },
  Log: { text: Schema.String },
})
type Message = typeof Message.Type
const Model = Schema.Struct({
  open: Schema.Array(Schema.String),
  debug: Schema.Array(Schema.String),
  hidden: Schema.Array(Schema.String),
  log: Schema.String,
})
type Model = typeof Model.Type
const toggle = (list: readonly string[], id: string, on: boolean) =>
  on ? [...new Set([...list, id])] : list.filter((x) => x !== id)

// Each section owns which rows are open, as an app would per message.
function section(name: string, open: readonly string[], view: (h: Html.H<Message>, m: Model) => View.Children<Message, never>) {
  return Html.component({ name, model: Model, message: Message }).make({
    init: () => ({ open, debug: [], hidden: [], log: '' }),
    update: {
      Open: ($, { id, open }) => $.evolve({ open: toggle($.model.open, id, open) }),
      Debug: ($, { id, on }) => $.evolve({ debug: toggle($.model.debug, id, on), log: on ? 'debug on' : '' }),
      Custom: ($, { id, show }) => $.evolve({ hidden: toggle($.model.hidden, id, !show) }),
      Log: ($, { text }) => $.evolve({ log: text }),
    },
    view: (h, m) => h.div.class('stack').children(...view(h, m)),
  })
}

const thinkingRow = (
  h: Html.H<Message>,
  m: Model,
  id: string,
  props: Omit<Parameters<typeof Thinking<Message>>[1], 'open' | 'key'>,
) =>
  h.div.children(
    Thinking(h, {
      ...props,
      key: id,
      open: m.open.includes(id),
      onOpenChange: (open) => Message.Open({ id, open }),
    }),
    props.error && h.output(m.log),
  )

const Thinkings = section('AgentThinkingDemo', ['streaming', 'plain', 'loading', 'error'], (h, m) => [
  thinkingRow(h, m, 'streaming', { thinking: true, content: reasoning, showLatestLine: true, animated: true }),
  thinkingRow(h, m, 'timed', { content: reasoningDone, duration: 3240 }),
  thinkingRow(h, m, 'plain', { content: reasoningDone }),
  thinkingRow(h, m, 'loading', { loading: true }),
  thinkingRow(h, m, 'error', {
    error: true,
    onRetry: Message.Log({ text: `retry × ${Number(m.log.split('× ')[1] ?? 0) + 1}` }),
  }),
])

const toolRow = (
  h: Html.H<Message>,
  m: Model,
  id: string,
  name: string,
  status: ToolCallStatus,
  args: string,
  extra: Partial<Parameters<typeof ToolCall<Message>>[1]> = {},
) =>
  h.div.children(
    ToolCall(h, {
      id,
      name,
      status,
      arguments: args,
      open: m.open.includes(id),
      onOpenChange: (open) => Message.Open({ id, open }),
      debug: m.debug.includes(id),
      onDebugChange: (on) => Message.Debug({ id, on }),
      onDelete: Message.Log({ text: 'delete' }),
      showCustomRender: !m.hidden.includes(id),
      onCustomRenderChange: (show) => Message.Custom({ id, show }),
      ...extra,
    }),
    h.output(m.log),
  )

const Tools = section('AgentToolsDemo', ['fetch', 'search', 'forecast'], (h, m) => [
  toolRow(h, m, 'fetch', 'fetch_forecast', 'streaming', streamingArgs),
  toolRow(h, m, 'shell', 'run_command', 'running', shellArgs),
  toolRow(h, m, 'search', 'search_trails', 'success', searchArgs, { result: searchResult }),
  toolRow(h, m, 'forecast', 'get_forecast', 'error', searchArgs, { error: errorText }),
])

const Intervention = section('AgentInterventionDemo', ['rejected', 'skipped', 'aborted'], (h, m) => [
  toolRow(h, m, 'pending', 'run_command', 'pending', shellArgs, {
    onApprove: Message.Log({ text: 'approve' }),
    onReject: Message.Log({ text: 'reject' }),
  }),
  toolRow(h, m, 'rejected', 'run_command', 'rejected', shellArgs, { rejectedReason }),
  toolRow(h, m, 'skipped', 'read_file', 'skipped', readArgs),
  toolRow(h, m, 'aborted', 'read_file', 'aborted', readArgs),
])

const Compact = section('AgentCompactDemo', [], (h, m) => [
  toolRow(h, m, 'c-search', 'search_trails', 'success', searchArgs, { result: searchResult, compact: true }),
  toolRow(h, m, 'c-shell', 'run_command', 'running', shellArgs, { compact: true }),
  toolRow(h, m, 'c-read', 'read_file', 'aborted', readArgs, { compact: true }),
])

// A tool with its own view: a card of the result, with the arguments one action away.
const Custom = section('AgentCustomDemo', ['custom'], (h, m) => [
  toolRow(h, m, 'custom', 'search_trails', 'success', searchArgs, {
    result: searchResult,
    identifier: 'trails',
    title: 'Search trails',
    children: h.div
      .class('trail-card')
      .children(h.strong('North ridge'), h.span('Open · updated 07:00'), h.span.class('closed').children('South loop · closed')),
  }),
  thinkingRow(h, m, 'custom-thinking', {
    content: h.ul.children(h.li('Check the trail conditions'), h.li('Compare both trails'), h.li('Plan the open one')),
    duration: 1800,
    compact: true,
  }),
])

const at = (id: string) => document.querySelector(`#${id} .effect`)!

export function mount() {
  launch(import.meta.hot, [
    BrowserHost.mount(Thinkings, {}, at('thinking')),
    BrowserHost.mount(Tools, {}, at('tools')),
    BrowserHost.mount(Intervention, {}, at('intervention')),
    BrowserHost.mount(Compact, {}, at('compact')),
    BrowserHost.mount(Custom, {}, document.querySelector('#custom')!),
  ])
  if (import.meta.hot) import.meta.hot.accept((next) => next?.mount())
}
