// Agent steps from the LobeChat app (lobehub/lobe-chat, MIT): the reasoning fold and the tool call row.
// Lobe UI 6.31 has neither; both are built from the ported Accordion, Block, Spin and Markdown.
import { Effect, Schema, Stream } from 'effect'
import { Mount, type View } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { Accordion } from '../accordion/index'
import { ActionIcon, Icon, type IconNode } from '../actions/index'
import { Button } from '../controls/index'
import { CopyButton } from '../copy-button/index'
import { ElapsedTime } from '../counters/index'
import { Alert } from '../feedback/index'
import { Block, Flexbox, Text } from '../layout/index'
import { Skeleton, Spin } from '../loading/index'
import { Markdown, type MarkdownProps } from '../markdown/index'
import { Tabs } from '../navigation/index'
import { Divider } from '../summary/index'

// Lucide 1.94 (ISC) icon data.
const atomIcon: IconNode = [
  ['circle', { cx: 12, cy: 12, r: 1 }],
  [
    'path',
    {
      d: 'M20.2 20.2c2.04-2.03.02-7.36-4.5-11.9-4.54-4.52-9.87-6.54-11.9-4.5-2.04 2.03-.02 7.36 4.5 11.9 4.54 4.52 9.87 6.54 11.9 4.5',
    },
  ],
  [
    'path',
    {
      d: 'M15.7 15.7c4.52-4.54 6.54-9.87 4.5-11.9-2.03-2.04-7.36-.02-11.9 4.5-4.52 4.54-6.54 9.87-4.5 11.9 2.03 2.04 7.36.02 11.9-4.5',
    },
  ],
]
const pauseIcon: IconNode = [
  ['rect', { x: 14, y: 3, width: 5, height: 18, rx: 1 }],
  ['rect', { x: 5, y: 3, width: 5, height: 18, rx: 1 }],
]
const skipIcon: IconNode = [
  ['path', { d: 'm15 14 5-5-5-5' }],
  ['path', { d: 'M4 20v-7a4 4 0 0 1 4-4h12' }],
]
const banIcon: IconNode = [
  ['circle', { cx: 12, cy: 12, r: 10 }],
  ['path', { d: 'M4.929 4.929 19.07 19.071' }],
]
const crossIcon: IconNode = [
  ['path', { d: 'M18 6 6 18' }],
  ['path', { d: 'm6 6 12 12' }],
]
const handIcon: IconNode = [
  ['path', { d: 'M18 11V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2' }],
  ['path', { d: 'M14 10V4a2 2 0 0 0-2-2 2 2 0 0 0-2 2v2' }],
  ['path', { d: 'M10 10.5V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2v8' }],
  ['path', { d: 'M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15' }],
]
const warnIcon: IconNode = [
  ['path', { d: 'm21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3' }],
  ['path', { d: 'M12 9v4' }],
  ['path', { d: 'M12 17h.01' }],
]
const checkIcon: IconNode = [['path', { d: 'M20 6 9 17l-5-5' }]]
const bugIcon: IconNode = [
  ['path', { d: 'M12 20v-9' }],
  ['path', { d: 'M14 7a4 4 0 0 1 4 4v3a6 6 0 0 1-12 0v-3a4 4 0 0 1 4-4z' }],
  ['path', { d: 'M14.12 3.88 16 2' }],
  ['path', { d: 'M21 21a4 4 0 0 0-3.81-4' }],
  ['path', { d: 'M21 5a4 4 0 0 1-3.55 3.97' }],
  ['path', { d: 'M22 13h-4' }],
  ['path', { d: 'M3 21a4 4 0 0 1 3.81-4' }],
  ['path', { d: 'M3 5a4 4 0 0 0 3.55 3.97' }],
  ['path', { d: 'M6 13H2' }],
  ['path', { d: 'm8 2 1.88 1.88' }],
  ['path', { d: 'M9 7.13V6a3 3 0 1 1 6 0v1.13' }],
]
const bugOffIcon: IconNode = [
  ['path', { d: 'M12 20v-8' }],
  ['path', { d: 'M12.656 7H14a4 4 0 0 1 4 4v1.344' }],
  ['path', { d: 'M14.12 3.88 16 2' }],
  ['path', { d: 'M17.123 17.123A6 6 0 0 1 6 14v-3a4 4 0 0 1 1.72-3.287' }],
  ['path', { d: 'm2 2 20 20' }],
  ['path', { d: 'M21 5a4 4 0 0 1-3.55 3.97' }],
  ['path', { d: 'M22 13h-3.344' }],
  ['path', { d: 'M3 21a4 4 0 0 1 3.81-4' }],
  ['path', { d: 'M3 5a4 4 0 0 0 3.55 3.97' }],
  ['path', { d: 'M6 13H2' }],
  ['path', { d: 'm8 2 1.88 1.88' }],
  ['path', { d: 'M9.712 4.06A3 3 0 0 1 15 6v1.13' }],
]
const trashIcon: IconNode = [
  ['path', { d: 'M10 11v6' }],
  ['path', { d: 'M14 11v6' }],
  ['path', { d: 'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6' }],
  ['path', { d: 'M3 6h18' }],
  ['path', { d: 'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2' }],
]
const wrapIcon: IconNode = [
  ['path', { d: 'm16 16-3 3 3 3' }],
  ['path', { d: 'M3 12h14.5a1 1 0 0 1 0 7H13' }],
  ['path', { d: 'M3 19h6' }],
  ['path', { d: 'M3 5h18' }],
]
const logsIcon: IconNode = ['M3 5h1', 'M3 12h1', 'M3 19h1', 'M8 5h1', 'M8 12h1', 'M8 19h1', 'M13 5h8', 'M13 12h8', 'M13 19h8'].map(
  (d) => ['path', { d }] as const,
)
const panelIcon: IconNode = [
  ['rect', { width: 18, height: 7, x: 3, y: 3, rx: 1 }],
  ['rect', { width: 7, height: 7, x: 3, y: 14, rx: 1 }],
  ['rect', { width: 7, height: 7, x: 14, y: 14, rx: 1 }],
]

const flag = (on: boolean | undefined) => (on ? '' : undefined)

// A step row's status sits in a small outlined box, borderless and smaller in compact density.
function StatusBox<Msg>(h: Html.H<Msg>, compact: boolean | undefined, children: View.Input<Msg>) {
  const size = compact ? 16 : 24
  return Block(h.span.class('lobe-agent-status'), {
    horizontal: true,
    align: 'center',
    justify: 'center',
    flex: 'none',
    gap: 4,
    width: size,
    height: size,
    variant: compact ? 'borderless' : 'outlined',
  }).children(children)
}

// Lobe's step rows: loose pads the trigger by 4px; compact drops the hover fill and the inline padding.
const stepStyles = (compact: boolean | undefined) =>
  compact ? undefined : { trigger: 'padding-block:4px;padding-inline:4px' }

// ---------------------------------------------------------------------------
// Thinking
// ---------------------------------------------------------------------------

export interface ThinkingTexts {
  readonly thinking: string
  /** The title once reasoning ends, given the duration in seconds with one decimal. */
  readonly thought: (seconds: string) => string
  /** The title once reasoning ends without a known duration. */
  readonly thoughtWithoutDuration: string
  readonly loadFailed: string
  readonly retry: string
}

const thinkingTexts: ThinkingTexts = {
  thinking: 'Deep thinking...',
  thought: (seconds) => `Deeply thought (in ${seconds} seconds)`,
  thoughtWithoutDuration: 'Deeply thought',
  loadFailed: "Couldn't load the thinking process",
  retry: 'Retry',
}

export interface ThinkingProps<Msg> {
  /** Keys the fold and its streaming Markdown; use the message id. */
  readonly key?: string
  /** Reasoning text, drawn as Markdown, or any view. */
  readonly content?: string | View.Input<Msg>
  /** The model is still reasoning: a spinner, a shiny title, and the body follows the stream. */
  readonly thinking?: boolean
  /** How long the reasoning took, in milliseconds. */
  readonly duration?: number
  /** Whether the reasoning is shown. The parent owns it, as with Accordion's `value`. */
  readonly open: boolean
  readonly onOpenChange?: (open: boolean) => NoInfer<Msg>
  /** Shows a skeleton while there is no content yet, such as while it is fetched. */
  readonly loading?: boolean
  /** With `onRetry` and no content, offers to load the reasoning again. */
  readonly error?: boolean
  readonly onRetry?: NoInfer<Msg>
  /** While thinking, the latest finished sentence beside the title. */
  readonly showLatestLine?: boolean
  /** Fades in streamed text, as Markdown's `animated`. */
  readonly animated?: boolean
  readonly markdownProps?: Omit<MarkdownProps<Msg>, 'children' | 'key'>
  /** Lobe's compact density: a smaller borderless status and no padding around the title. */
  readonly compact?: boolean
  readonly texts?: Partial<ThinkingTexts>
  readonly className?: string
}

const sentenceEnd = /[。！？!?]|\.(?=\s|$)/
// Drops the inline Markdown a headline does not need.
const plain = (text: string) =>
  text
    .replace(/^\s*(?:[-*+]|\d+\.|#+)\s+/, '')
    .replace(/(\*\*|__|\*|_|`)(.+?)\1/g, '$2')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()

/** LobeChat's latest reasoning line: the paragraph still streaming only offers its finished sentences. */
function latestReasoningLine(content: string) {
  const paragraphs = content.replaceAll('\r\n', '\n').split(/\n\s*\n/)
  for (let i = paragraphs.length - 1; i >= 0; i--) {
    let rest = paragraphs[i]!.trim()
    if (!rest) continue
    const finished: string[] = []
    for (let match = sentenceEnd.exec(rest); match; match = sentenceEnd.exec(rest)) {
      const end = match.index + match[0].length
      const sentence = rest.slice(0, end).trim()
      if (sentence) finished.push(sentence)
      rest = rest.slice(end)
    }
    rest = rest.trim()
    const candidate = i < paragraphs.length - 1 && rest ? rest : finished.at(-1)
    if (candidate) return plain(candidate)
  }
  return ''
}

// Keeps the reasoning scrolled to its end while it streams, until the reader scrolls more than
// 120px up; scrolling back down resumes following.
const Follow = Mount.makeStream(
  'Thinking.Follow',
  { args: { active: Schema.Boolean } },
  (scroller: HTMLElement, _initial, changes) =>
    changes.pipe(
      Stream.switchMap(({ active }) =>
        Stream.callback<never>(() =>
          Effect.acquireRelease(
            Effect.sync(() => {
              if (!active) return () => {}
              let stick = true
              const onScroll = () => {
                stick = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight <= 120
              }
              const follow = () => {
                if (stick) scroller.scrollTop = scroller.scrollHeight
              }
              const mutations = new MutationObserver(follow)
              mutations.observe(scroller, { childList: true, subtree: true, characterData: true })
              const resize = new ResizeObserver(follow)
              if (scroller.firstElementChild) resize.observe(scroller.firstElementChild)
              scroller.addEventListener('scroll', onScroll, { passive: true })
              follow()
              return () => {
                mutations.disconnect()
                resize.disconnect()
                scroller.removeEventListener('scroll', onScroll)
              }
            }),
            (stop) => Effect.sync(stop),
          ),
        ),
      ),
    ),
)

/**
 * LobeChat's reasoning fold: one Accordion row whose title says the model is thinking (a spinner
 * and shiny text) or how long it thought (an atom, purple while open), and whose panel scrolls the
 * reasoning, at most `min(40vh, 320px)` tall.
 */
export function Thinking<Msg>(h: Html.H<Msg>, options: ThinkingProps<Msg>) {
  const { key = 'thinking', content, thinking, duration, open, onOpenChange, loading, error, onRetry, compact } =
    options
  const t = { ...thinkingTexts, ...options.texts }
  const latest = options.showLatestLine && thinking && typeof content === 'string' ? latestReasoningLine(content) : ''
  const status = StatusBox(
    h,
    compact,
    thinking
      ? // The title beside it already says so; the spinner stays silent.
        h.span.class('lobe-agent-thinking__spin').attr('aria-hidden', 'true').children(Spin(h, { size: 'small' }))
      : Icon(h, { icon: atomIcon, color: open ? 'var(--lobe-purple)' : 'var(--lobe-color-text-description)' }),
  )
  const title = Flexbox(h.div.class('lobe-agent-thinking__title'), { horizontal: true, align: 'center', gap: 6 }).children(
    status,
    thinking
      ? Text(h.span.class('lobe-agent-thinking__status'), { shiny: true }).children(t.thinking)
      : Text(h.div, { type: 'secondary' }).children(
          duration ? t.thought((duration / 1000).toFixed(1)) : t.thoughtWithoutDuration,
        ),
    latest && h.span.class('lobe-agent-thinking__latest').children(latest),
  )
  const empty = content === undefined || content === null || content === ''
  const body =
    loading && empty
      ? Skeleton(h, { height: 48, width: '100%' })
      : error && empty && onRetry !== undefined
        ? Flexbox(h.div, { horizontal: true, align: 'center', gap: 4, paddingBlock: 4 }).children(
            Text(h.span, { type: 'secondary' }).children(t.loadFailed),
            Button(h, { label: t.retry, size: 'small', variant: 'link', onPress: onRetry }),
          )
        : typeof content === 'string'
          ? Markdown(h, {
              variant: 'chat',
              ...options.markdownProps,
              key: `${key}-content`,
              animated: options.animated ?? options.markdownProps?.animated,
              children: content,
            })
          : content
  return Accordion(h, {
    key,
    gap: 8,
    indicatorPlacement: 'inline',
    className: Html.classNames('lobe-agent-thinking', options.className),
    styles: stepStyles(compact),
    value: open ? ['thinking'] : [],
    onValueChange: onOpenChange && ((value) => onOpenChange(value.length > 0)),
    items: [
      {
        key: 'thinking',
        title,
        children: h.div
          .class('lobe-agent-thinking__scroll')
          .attrs({ 'data-compact': flag(compact), 'aria-busy': thinking ? 'true' : undefined })
          .onMount(Follow({ active: !!thinking && open }))
          .children(h.div.children(body)),
      },
    ],
  })
}

// ---------------------------------------------------------------------------
// ToolCall
// ---------------------------------------------------------------------------

/**
 * Where a call stands. `streaming`: the model is still writing its arguments. `running`: it
 * executes. `pending`: it waits for the user's approval. `warning`: it finished with a result to
 * double-check. `rejected` and `skipped` come from the user, `aborted` from a stopped run.
 */
export type ToolCallStatus =
  | 'streaming'
  | 'running'
  | 'success'
  | 'warning'
  | 'error'
  | 'pending'
  | 'rejected'
  | 'skipped'
  | 'aborted'

export interface ToolCallTexts {
  /** What a screen reader hears for each status icon. */
  readonly status: Readonly<Record<ToolCallStatus, string>>
  readonly arguments: string
  readonly response: string
  readonly functionCall: string
  readonly error: string
  readonly wrapOn: string
  readonly wrapOff: string
  readonly debugOn: string
  readonly debugOff: string
  readonly showArguments: string
  readonly showCustom: string
  readonly delete: string
  readonly needsApproval: string
  readonly approve: string
  readonly reject: string
  readonly rejected: string
  readonly rejectedWithReason: (reason: string) => string
  readonly skipped: string
  readonly aborted: string
}

const toolTexts: ToolCallTexts = {
  status: {
    streaming: 'Preparing',
    running: 'Running',
    success: 'Done',
    warning: 'Done with warnings',
    error: 'Failed',
    pending: 'Waiting for approval',
    rejected: 'This tool call was rejected',
    skipped: 'You skipped this step',
    aborted: 'You canceled this tool call',
  },
  arguments: 'Arguments',
  response: 'Response',
  functionCall: 'Function call',
  error: 'Error log',
  wrapOn: 'Enable word wrap',
  wrapOff: 'Disable word wrap',
  debugOn: 'View tool call info',
  debugOff: 'Debug off',
  showArguments: 'View arguments',
  showCustom: 'View tool UI',
  delete: 'Delete call',
  needsApproval: 'This tool call needs your approval',
  approve: 'Approve',
  reject: 'Reject',
  rejected: 'This tool call was rejected',
  rejectedWithReason: (reason) => `This tool call was rejected: ${reason}`,
  skipped: 'You skipped this step',
  aborted: 'You canceled this tool call',
}

export interface ToolCallProps<Msg> {
  /** The tool call id; keys the row and its parts. */
  readonly id: string
  /** The function the model called, such as `search_trails`. */
  readonly name: string
  /** The tool or plugin that owns the function; shown in the debug panel. */
  readonly identifier?: string
  /** The row's action label; `name` by default. */
  readonly title?: View.Input<Msg>
  /** The informative argument beside the title; taken from the arguments by default, `false` hides it. */
  readonly keyword?: string | false
  /** The arguments as the model wrote them: JSON, possibly cut off while it streams. */
  readonly arguments?: string
  readonly status: ToolCallStatus
  /** When execution started, for the running timer; the row's first draw by default. */
  readonly startTime?: number
  /** The tool's output. JSON is shown indented. */
  readonly result?: string
  /** The tool's error, shown above the result. */
  readonly error?: string
  /** Why the user rejected the call. */
  readonly rejectedReason?: string
  /** The tool's own view of its result, which replaces the arguments and response. */
  readonly children?: View.Input<Msg>
  /** With `children`, whether they or the arguments show; with `onCustomRenderChange` the row offers both. */
  readonly showCustomRender?: boolean
  readonly onCustomRenderChange?: (show: boolean) => NoInfer<Msg>
  /** Whether the details show. A pending call and `alwaysExpand` always show them. */
  readonly open: boolean
  readonly onOpenChange?: (open: boolean) => NoInfer<Msg>
  /** Keeps the details open and hides the indicator. */
  readonly alwaysExpand?: boolean
  /** Offered while the call is pending. */
  readonly onApprove?: NoInfer<Msg>
  readonly onReject?: NoInfer<Msg>
  readonly onDelete?: NoInfer<Msg>
  /** Shows the raw call in tabs above the details; `onDebugChange` adds the toggle. */
  readonly debug?: boolean
  readonly onDebugChange?: (debug: boolean) => NoInfer<Msg>
  /** Lobe's compact density. */
  readonly compact?: boolean
  readonly texts?: Partial<Omit<ToolCallTexts, 'status'>> & { readonly status?: Partial<ToolCallTexts['status']> }
  readonly className?: string
}

// Closes what a cut-off JSON text left open; when that is not enough, drops the last unfinished
// member and tries again, as LobeChat's partial-json does.
function parsePartial(text: string): unknown {
  let cut = text.trim()
  for (let attempt = 0; attempt < 64 && cut; attempt++) {
    const stack: string[] = []
    const marks: number[] = []
    let string = false
    let escape = false
    for (let i = 0; i < cut.length; i++) {
      const ch = cut[i]
      if (string) {
        if (escape) escape = false
        else if (ch === '\\') escape = true
        else if (ch === '"') string = false
        continue
      }
      if (ch === '"') string = true
      else if (ch === '{' || ch === '[') {
        stack.push(ch === '{' ? '}' : ']')
        marks.push(i + 1)
      } else if (ch === '}' || ch === ']') stack.pop()
      else if (ch === ',') marks.push(i)
    }
    let closed = cut
    if (string) closed = (escape ? closed.slice(0, -1) : closed) + '"'
    closed = closed.replace(/[\s,:]+$/, '') + stack.reverse().join('')
    try {
      return JSON.parse(closed)
    } catch {
      const mark = marks.filter((m) => m < cut.length).at(-1)
      if (mark === undefined) return undefined
      cut = cut.slice(0, mark)
    }
  }
  return undefined
}

function parseArguments(raw: string | undefined) {
  const text = raw?.trim() ?? ''
  if (!text) return { value: {} as unknown, complete: true }
  try {
    return { value: JSON.parse(text) as unknown, complete: true }
  } catch {
    return { value: parsePartial(text) ?? text, complete: false }
  }
}

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const keywordKeys = [
  ['name', 'title', 'skill', 'description', 'prompt'],
  ['command', 'cmd', 'script'],
  ['query', 'q', 'pattern', 'keywords'],
  ['file_path', 'filePath', 'path', 'filename', 'file'],
  ['url', 'urls'],
  ['summary'],
]

/** LobeChat's tool keyword: a description, else the command, query, file name, host or summary. */
function toolCallKeyword(args: unknown): string | undefined {
  if (!record(args)) return undefined
  for (const [group, keys] of keywordKeys.entries()) {
    for (const key of keys) {
      const raw = args[key]
      const value = (Array.isArray(raw) ? raw[0] : raw) as unknown
      if (typeof value !== 'string' || !value.trim()) continue
      const text = value.trim()
      if (group === 1) return text.split('\n')[0]!.trim()
      if (group === 3) return text.replace(/[/\\]+$/, '').split(/[/\\]/).pop() || text
      if (group === 4) {
        try {
          return new URL(text).hostname
        } catch {
          return text
        }
      }
      return text
    }
  }
  return undefined
}

const formatValue = (value: unknown): string => {
  if (Array.isArray(value)) return value.map((v) => (typeof v === 'object' ? JSON.stringify(v) : String(v))).join(', ')
  if (record(value))
    return Object.entries(value)
      .map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`)
      .join(', ')
  return String(value)
}

function pretty(text: string | undefined) {
  if (!text) return ''
  try {
    const value: unknown = JSON.parse(text)
    return typeof value === 'string' ? value : JSON.stringify(value, null, 2)
  } catch {
    return text
  }
}

// The arguments block's word-wrap switch is view state, kept on the element like a native toggle.
const WrapToggle = Mount.makeStream('ToolCall.Wrap', { args: {} }, (block: HTMLElement) =>
  Stream.callback<never>(() =>
    Effect.acquireRelease(
    Effect.sync(() => {
      const button = block.querySelector<HTMLButtonElement>('[data-wrap-toggle]')
      const sync = () => {
        const on = block.hasAttribute('data-wrap')
        button?.setAttribute('aria-pressed', String(on))
        button?.toggleAttribute('data-active', on)
        const title = button?.getAttribute(on ? 'data-title-off' : 'data-title-on')
        if (button && title) button.title = title
      }
      const toggle = () => {
        block.toggleAttribute('data-wrap')
        sync()
      }
      button?.addEventListener('click', toggle)
      sync()
      return () => button?.removeEventListener('click', toggle)
    }),
    (stop) => Effect.sync(stop),
    ),
  ),
)

function code<Msg>(h: Html.H<Msg>, text: string) {
  return h.pre.class('lobe-agent-tool__code').children(h.code(text))
}

/**
 * LobeChat's tool call row: an Accordion row titled by a status icon, the action and its keyword
 * in the code font, and a timer while it runs. Its details show the arguments and the response, the
 * tool's own view, an approval prompt, or why the call did not run; hovering reveals the debug,
 * view and delete actions.
 */
export function ToolCall<Msg>(h: Html.H<Msg>, options: ToolCallProps<Msg>) {
  const { id, name, status, compact, children, onDebugChange, onCustomRenderChange, onDelete } = options
  const t = { ...toolTexts, ...options.texts, status: { ...toolTexts.status, ...options.texts?.status } }
  const args = parseArguments(options.arguments)
  const loading = status === 'streaming' || status === 'running'
  const keyword = options.keyword === false ? undefined : (options.keyword ?? toolCallKeyword(args.value))
  const showCustom = children != null && children !== false && options.showCustomRender !== false
  const unrun = status === 'pending' || status === 'rejected' || status === 'skipped' || status === 'aborted'

  const icon = (node: IconNode, color: string) => Icon(h, { icon: node, color, label: t.status[status] })
  const glyph = {
    streaming: () => Spin(h, { size: 'small', variant: 'network', label: t.status.streaming }),
    running: () => Spin(h, { size: 'small', variant: 'network', label: t.status.running }),
    success: () => icon(checkIcon, 'var(--lobe-color-success)'),
    warning: () => icon(warnIcon, 'var(--lobe-color-warning)'),
    error: () => icon(crossIcon, 'var(--lobe-color-error)'),
    pending: () => icon(handIcon, 'var(--lobe-color-info)'),
    rejected: () => icon(banIcon, 'var(--lobe-color-text-tertiary)'),
    skipped: () => icon(skipIcon, 'var(--lobe-color-text-tertiary)'),
    aborted: () => icon(pauseIcon, 'var(--lobe-color-text-tertiary)'),
  }[status]()
  const statusBox = StatusBox(
    h,
    compact,
    unrun && status !== 'pending' ? h.span.attr('title', t.status[status]).children(glyph) : glyph,
  )
  const title = Flexbox(h.div.class('lobe-agent-tool__inspector'), { horizontal: true, align: 'center', gap: 6 }).children(
    statusBox,
    h.div
      .class('lobe-agent-tool__title')
      .attrs({ 'data-aborted': flag(status === 'aborted'), 'data-compact': flag(compact) })
      .children(
        Text(h.span.class('lobe-agent-tool__label'), { shiny: loading }).children(options.title ?? name),
        keyword && h.span.class('lobe-agent-tool__keyword').children(keyword),
      ),
    status === 'running' &&
      Text(h.span.class('lobe-agent-tool__time'), { type: 'secondary', fontSize: 12 }).children(
        ElapsedTime(h, { startTime: options.startTime, running: true }),
      ),
  )

  const argumentsBlock = () => {
    const value = args.value
    const rows = record(value) ? Object.entries(value) : []
    const content = record(value)
      ? rows.length > 0 &&
        h.dl
          .class('lobe-agent-tool__args')
          .attr('data-loading', flag(!args.complete))
          .children(
            ...rows.map(([key, item]) => {
              const text = item === undefined || item === null || item === '' ? '--' : formatValue(item)
              return h.div
                .class('lobe-agent-tool__arg')
                .children(
                  h.dt
                    .class('lobe-agent-tool__arg-key')
                    .children(
                      Text(h.span.class('lobe-agent-tool__arg-label'), { shiny: !args.complete, ellipsis: true }).children(
                        key,
                      ),
                    ),
                  h.dd
                    .class('lobe-agent-tool__arg-value')
                    .children(
                      h.span.class('lobe-agent-tool__arg-text').children(text),
                      CopyButton(h, {
                        key: `${id}-copy-${key}`,
                        props: { content: text, size: 'small' },
                        onEmit: () => undefined,
                      }),
                    ),
                )
            }),
          )
      : typeof value === 'string' && value
        ? code(h, value)
        : Array.isArray(value) && code(h, JSON.stringify(value, null, 2))
    const result = pretty(options.result)
    return Block(h.div.class('lobe-agent-tool__block'), { variant: 'outlined', width: '100%' })
      .onMount(WrapToggle())
      .children(
        Flexbox(h.div.class('lobe-agent-tool__block-head'), {
          horizontal: true,
          align: 'center',
          gap: 4,
          justify: 'space-between',
          paddingBlock: 8,
          paddingInline: 16,
        }).children(
          Text(h.div, {}).children(t.arguments),
          ActionIcon(h, { icon: wrapIcon, label: t.wrapOn, title: t.wrapOn, size: 'small' }).attrs({
            'data-wrap-toggle': '',
            'data-title-on': t.wrapOn,
            'data-title-off': t.wrapOff,
          }),
        ),
        Divider(h),
        content,
        result && Divider(h),
        result &&
          Flexbox(h.div, { paddingBlock: '8px 0', paddingInline: 16 }).children(Text(h.div, {}).children(t.response)),
        result && code(h, result),
      )
  }

  const note = (node: IconNode, color: string, text: string) =>
    Flexbox(h.div.class('lobe-agent-tool__note'), { horizontal: true, align: 'center', gap: 8 }).children(
      Icon(h, { icon: node, color }),
      h.div.children(text),
    )

  const detail = (() => {
    switch (status) {
      case 'rejected':
        return [note(
          warnIcon,
          'var(--lobe-color-warning)',
          options.rejectedReason ? t.rejectedWithReason(options.rejectedReason) : t.rejected,
        )]
      case 'skipped':
        return [note(skipIcon, 'var(--lobe-color-text-tertiary)', t.skipped)]
      case 'aborted':
        return [note(pauseIcon, 'var(--lobe-color-text-tertiary)', t.aborted)]
      case 'pending':
        return [
          argumentsBlock(),
          (options.onApprove !== undefined || options.onReject !== undefined) &&
            Flexbox(h.div.class('lobe-agent-tool__approval'), {
              horizontal: true,
              align: 'center',
              justify: 'space-between',
              gap: 8,
            }).children(
              Text(h.span, { type: 'secondary' }).children(t.needsApproval),
              Flexbox(h.div, { horizontal: true, gap: 8 }).children(
                options.onReject !== undefined &&
                  Button(h, { label: t.reject, size: 'small', onPress: options.onReject }),
                options.onApprove !== undefined &&
                  Button(h, { label: t.approve, size: 'small', variant: 'primary', onPress: options.onApprove }),
              ),
            ),
        ]
      default:
        return [
          status === 'error' &&
            options.error &&
            Alert(h, { key: `${id}-error`, type: 'error', title: options.error }),
          showCustom ? children : argumentsBlock(),
        ]
    }
  })()

  const debugPanel =
    options.debug &&
    Block(h.div.class('lobe-agent-tool__debug'), { variant: 'outlined', width: '100%' }).children(
      Tabs(h, {
        key: `${id}-debug`,
        label: t.debugOn,
        size: 'small',
        defaultActiveKey: 'arguments',
        items: [
          {
            key: 'arguments',
            label: t.arguments,
            children: code(h, args.complete ? pretty(options.arguments) : (options.arguments ?? '')),
          },
          { key: 'response', label: t.response, children: code(h, pretty(options.result)) },
          {
            key: 'function_call',
            label: t.functionCall,
            children: code(
              h,
              JSON.stringify({ apiName: name, arguments: options.arguments, id, identifier: options.identifier }, null, 2),
            ),
          },
          ...(options.error ? [{ key: 'error', label: t.error, children: code(h, options.error) }] : []),
        ],
      }),
    )

  const actions = [
    children != null &&
      children !== false &&
      onCustomRenderChange &&
      !unrun &&
      ActionIcon(h, {
        icon: showCustom ? logsIcon : panelIcon,
        label: showCustom ? t.showArguments : t.showCustom,
        title: showCustom ? t.showArguments : t.showCustom,
        size: 'small',
        onClick: onCustomRenderChange(!showCustom),
      }),
    onDebugChange &&
      ActionIcon(h, {
        icon: options.debug ? bugOffIcon : bugIcon,
        label: options.debug ? t.debugOff : t.debugOn,
        title: options.debug ? t.debugOff : t.debugOn,
        size: 'small',
        onClick: onDebugChange(!options.debug),
      }).attrs({ 'aria-pressed': options.debug ? 'true' : 'false', 'data-active': flag(options.debug) }),
    onDelete !== undefined &&
      ActionIcon(h, { icon: trashIcon, label: t.delete, title: t.delete, size: 'small', onClick: onDelete }).attr(
        'data-danger',
        '',
      ),
  ].filter((action) => action !== false && action !== undefined)

  const open = options.open || options.alwaysExpand === true || status === 'pending'
  return h.div
    .class(Html.classNames('lobe-agent-tool', options.className))
    .attrs({ 'data-status': status, 'data-compact': flag(compact) })
    .children(
      Accordion(h, {
        key: id,
        indicatorPlacement: 'inline',
        hideIndicator: options.alwaysExpand,
        styles: stepStyles(compact),
        value: open ? [id] : [],
        onValueChange: options.onOpenChange && ((value) => options.onOpenChange!(value.includes(id))),
        items: [
          {
            key: id,
            title,
            action: actions.length > 0 && actions,
            children: Flexbox(h.div, { gap: 8, paddingBlock: 8 }).children(
              debugPanel,
              ...detail,
              h.div.class('lobe-agent-tool__end').children(Divider(h, { dashed: true })),
            ),
          },
        ],
      }),
    )
}
