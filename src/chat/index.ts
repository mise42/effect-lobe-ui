// Lobe UI 6.31 chat (MIT, see LICENSE.lobe-ui): ChatItem, ChatList and the message editors.
import { Effect, Schema, Stream } from 'effect'
import { Command, Component, Mount, UiSchema, type View } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { Menu, ToastProvider } from 'effect/ui/kit'
import { classes as c } from '../../lib/styles/chat'
import { classes as group } from '../../lib/styles/button-group'
import { ActionIcon, Icon, type IconNode } from '../actions/index'
import { CodeEditor } from '../code-editor/index'
import { Select } from '../choices/index'
import { Button } from '../controls/index'
import { Modal } from '../display/index'
import { Alert, Tag } from '../feedback/index'
import { Avatar } from '../identity/index'
import { Flexbox } from '../layout/index'
import { Markdown, type MarkdownProps } from '../markdown/index'
import { toast, ToastHost } from '../messaging/index'
import { Divider } from '../summary/index'
import { TextArea } from '../textarea/index'

// Lucide 1.94 (ISC) icon data.
const loader: IconNode = [['path', { d: 'M21 12a9 9 0 1 1-6.219-8.56' }]]
const copyIcon: IconNode = [
  ['rect', { width: 14, height: 14, x: 8, y: 8, rx: 2, ry: 2 }],
  ['path', { d: 'M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2' }],
]
const editIcon: IconNode = [
  ['path', { d: 'M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7' }],
  [
    'path',
    {
      d: 'M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z',
    },
  ],
]
const regenerateIcon: IconNode = [
  ['path', { d: 'M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8' }],
  ['path', { d: 'M21 3v5h-5' }],
]
const trashIcon: IconNode = [
  ['path', { d: 'M10 11v6' }],
  ['path', { d: 'M14 11v6' }],
  ['path', { d: 'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6' }],
  ['path', { d: 'M3 6h18' }],
  ['path', { d: 'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2' }],
]
const timerIcon: IconNode = [
  ['line', { x1: 10, x2: 14, y1: 2, y2: 2 }],
  ['line', { x1: 12, x2: 15, y1: 14, y2: 11 }],
  ['circle', { cx: 12, cy: 14, r: 8 }],
]
const plusIcon: IconNode = [
  ['path', { d: 'M5 12h14' }],
  ['path', { d: 'M12 5v14' }],
]
const saveIcon: IconNode = [
  ['path', { d: 'M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z' }],
  ['path', { d: 'M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7' }],
  ['path', { d: 'M7 3v4a1 1 0 0 0 1 1h7' }],
]
const resetIcon: IconNode = [
  ['path', { d: 'M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8' }],
  ['path', { d: 'M3 3v5h5' }],
]
const chevronIcon: IconNode = [['path', { d: 'm9 18 6-6-6-6' }]]
const moreIcon: IconNode = [6, 12, 18].map((cx) => ['circle', { cx, cy: 12, r: 1 }])

const fn = <F>() => Schema.declare((v: unknown): v is F => typeof v === 'function')
const flag = (on: boolean | undefined) => (on ? '' : undefined)
const present = (v: unknown) => v !== undefined && v !== null && v !== false && v !== ''

// ---------------------------------------------------------------------------
// Shared message types
// ---------------------------------------------------------------------------

/** Lobe `MetaData`: who sent a message. `avatar` is an image URL or short text such as an emoji. */
export interface ChatMetaData {
  readonly avatar?: string
  readonly backgroundColor?: string
  readonly title?: string
  readonly description?: string
  readonly tags?: readonly string[]
}

export interface ChatMessageError {
  readonly type: string | number
  readonly message: string
  readonly body?: unknown
}

export interface ChatMessage {
  readonly id: string
  readonly content: string
  /** `user`, `assistant`, `system`, `function` or the app's own role, such as `tool`. */
  readonly role: string
  readonly meta: ChatMetaData
  readonly createAt: number
  readonly updateAt: number
  readonly error?: ChatMessageError
  readonly extra?: unknown
  readonly parentId?: string
}

export interface LLMMessage {
  readonly role: 'system' | 'user' | 'assistant' | 'function'
  readonly content: string
}

/** The Alert drawn for a failed message. */
export interface ChatItemError<Msg> {
  readonly title?: View.Input<Msg>
  readonly description?: View.Input<Msg>
  readonly type?: 'error' | 'warning' | 'info' | 'success'
}

// ---------------------------------------------------------------------------
// MessageInput
// ---------------------------------------------------------------------------

export interface MessageInputButton {
  readonly key: string
  readonly label: string
  readonly variant?: 'default' | 'primary' | 'text' | 'link'
  readonly danger?: boolean
  readonly disabled?: boolean
  readonly loading?: boolean
}
type RenderButtons = (text: string) => readonly MessageInputButton[]
const size = Schema.optional(Schema.Literals(['small', 'middle', 'large']))
const InputTexts = Schema.optional(
  Schema.Struct({ confirm: Schema.optional(Schema.String), cancel: Schema.optional(Schema.String) }),
)
const InputMessage = UiSchema.TaggedEnum({
  Edit: { value: Schema.String },
  Confirm: {},
  Cancel: {},
  Press: { key: Schema.String },
})
const InputEvents = UiSchema.TaggedEnum({
  Confirmed: { value: Schema.String },
  Cancelled: {},
  // Sent after Confirmed or Cancelled, so EditableMessage can leave editing in its own message.
  Ended: {},
  Pressed: { key: Schema.String, value: Schema.String },
})
// Entering edit mode moves focus into the draft, with the caret at the end.
const FocusDraft = Mount.make('MessageInput.Focus', {}, (root: HTMLElement) =>
  Effect.sync(() => {
    const field = root.querySelector('textarea')
    if (!field || root.contains(document.activeElement)) return
    field.focus({ preventScroll: true })
    field.setSelectionRange(field.value.length, field.value.length)
  }).pipe(Effect.as(Component.noop)),
)

const mod = ({ ctrl, meta }: { readonly ctrl: boolean; readonly meta: boolean }) => ctrl || meta

const Editor = Html.component({
  name: 'ChatMessageInput',
  props: Schema.Struct({
    defaultValue: Schema.optional(Schema.String),
    placeholder: Schema.optional(Schema.String),
    language: Schema.optional(Schema.String),
    variant: Schema.optional(Schema.Literals(['borderless', 'filled', 'outlined'])),
    editButtonSize: size,
    shortcut: Schema.optional(Schema.Boolean),
    mobile: Schema.optional(Schema.Boolean),
    height: Schema.optional(Schema.Union([Schema.Number, Schema.String])),
    text: InputTexts,
    renderButtons: Schema.optional(fn<RenderButtons>()),
    className: Schema.optional(Schema.String),
    editorClassName: Schema.optional(Schema.String),
  }),
  model: Schema.Struct({ value: Schema.String }),
  message: InputMessage,
  events: InputEvents,
}).make({
  init: ({ props }) => ({ value: props.defaultValue ?? '' }),
  update: {
    Edit: ($, { value }) => $.evolve({ value }),
    Confirm: ($) => $.emit(InputEvents.Confirmed({ value: $.model.value }), InputEvents.Ended()),
    Cancel: ($) => $.emit(InputEvents.Cancelled(), InputEvents.Ended()),
    Press: ($, { key }) => $.emit(InputEvents.Pressed({ key, value: $.model.value })),
  },
  view: (h, { value }) => {
    const p = h.props
    const sizeOf = p.editButtonSize ?? 'middle'
    const confirm = p.text?.confirm || 'Confirm'
    const cancel = p.text?.cancel || 'Cancel'
    const editorClass = Html.classNames(
      'lobe-chat-message-input__editor lobe-message-input-editor',
      p.editorClassName,
    )
    const edit = (value: string) => InputMessage.Edit({ value })
    const buttons = p.renderButtons
      ? p.renderButtons(value).map((b) =>
          Button(h, { ...b, size: sizeOf, onPress: InputMessage.Press({ key: b.key }) }).key(b.key),
        )
      : [
          Button(h, { label: confirm, variant: 'primary', size: sizeOf, onPress: InputMessage.Confirm() })
            .class('lobe-chat-message-input__confirm')
            .attrs({
              title: p.shortcut ? `${confirm} (Mod+Enter)` : undefined,
              'aria-keyshortcuts': p.shortcut ? 'Control+Enter Meta+Enter' : undefined,
            }),
          Button(h, { label: cancel, size: sizeOf, onPress: InputMessage.Cancel() })
            .class('lobe-chat-message-input__cancel')
            .attrs({
              title: p.shortcut ? `${cancel} (Esc)` : undefined,
              'aria-keyshortcuts': p.shortcut ? 'Escape' : undefined,
            }),
        ]
    const root = Flexbox(h.div, { gap: 16 })
      .class(c.input, 'lobe-chat-message-input', p.className)
      .attr('data-editing', '')
      .onMount(FocusDraft())
    return (
      p.shortcut
        ? root.on(
            'keydown',
            (key) =>
              key.composing
                ? undefined
                : key.key === 'Enter' && mod(key)
                  ? InputMessage.Confirm()
                  : key.key === 'Escape'
                    ? InputMessage.Cancel()
                    : undefined,
            { preventDefault: true },
          )
        : root
    ).children(
      p.mobile
        ? h.div
            .class(editorClass)
            .children(
              TextArea(h, { value, autoSize: true, placeholder: p.placeholder, onUpdate: (e) => edit(e.value) }),
            )
        : CodeEditor(h, {
            value,
            language: p.language ?? 'markdown',
            placeholder: p.placeholder,
            variant: p.variant ?? 'borderless',
            ariaLabel: p.placeholder ?? 'Message',
            height: p.height === 'auto' ? undefined : p.height,
            className: editorClass,
            onValueChange: edit,
          }),
      Flexbox(h.div, { direction: 'horizontal-reverse', gap: 8 })
        .class('lobe-chat-message-input__actions')
        .children(buttons),
    )
  },
})

export interface MessageInputProps<Msg> {
  readonly key?: string
  /** The starting draft. The editor keeps its own draft afterwards; change `key` to start over. */
  readonly defaultValue?: string
  readonly placeholder?: string
  readonly language?: string
  readonly variant?: 'borderless' | 'filled' | 'outlined'
  readonly editButtonSize?: 'small' | 'middle' | 'large'
  /** Mod+Enter confirms and Escape cancels while focus is inside. */
  readonly shortcut?: boolean
  /** Lobe's mobile layout: an auto-sized TextArea instead of the CodeEditor. */
  readonly mobile?: boolean
  readonly height?: number | string
  readonly text?: { readonly confirm?: string; readonly cancel?: string }
  /** Replaces Confirm and Cancel. Each press sends `onButtonClick` with the current draft. */
  readonly renderButtons?: RenderButtons
  readonly onButtonClick?: (key: string, text: string) => NoInfer<Msg>
  readonly onConfirm?: (text: string) => NoInfer<Msg>
  readonly onCancel?: NoInfer<Msg>
  readonly className?: string
  readonly editorClassName?: string
}

function messageInput<Msg>(h: Html.H<Msg>, o: MessageInputProps<Msg>, onEnd?: Msg) {
  const { key, onConfirm, onCancel, onButtonClick, ...props } = o
  return Editor(h, {
    key,
    props,
    onEmit: {
      Confirmed: ({ value }) => onConfirm?.(value),
      Cancelled: () => onCancel,
      Ended: () => onEnd,
      Pressed: ({ key, value }) => onButtonClick?.(key, value),
    },
  })
}

/** Lobe `MessageInput`: a Markdown draft editor with Confirm and Cancel. */
export function MessageInput<Msg>(h: Html.H<Msg>, options: MessageInputProps<Msg>) {
  return messageInput(h, options)
}

// ---------------------------------------------------------------------------
// MessageModal
// ---------------------------------------------------------------------------

const ModalTexts = Schema.optional(
  Schema.Struct({
    cancel: Schema.optional(Schema.String),
    confirm: Schema.optional(Schema.String),
    edit: Schema.optional(Schema.String),
    title: Schema.optional(Schema.String),
  }),
)
const ModalMessage = UiSchema.TaggedEnum({
  Edit: { value: Schema.String },
  StartEdit: {},
  Confirm: {},
  StopEdit: {},
  Close: {},
  Reset: { value: Schema.String },
})
const ModalEvents = UiSchema.TaggedEnum({
  OpenChanged: { open: Schema.Boolean },
  EditingChanged: { editing: Schema.Boolean },
  Changed: { value: Schema.String },
})

const Viewer = Html.component({
  name: 'ChatMessageModal',
  props: Schema.Struct({
    open: Schema.Boolean,
    editing: Schema.optional(Schema.Boolean),
    value: Schema.String,
    placeholder: Schema.optional(Schema.String),
    language: Schema.optional(Schema.String),
    height: Schema.optional(Schema.Union([Schema.Number, Schema.String])),
    text: ModalTexts,
    mobile: Schema.optional(Schema.Boolean),
    footer: Schema.Boolean,
    className: Schema.optional(Schema.String),
  }),
  slots: ['extra', 'footer'],
  model: Schema.Struct({ editing: Schema.Boolean, draft: Schema.String }),
  message: ModalMessage,
  events: ModalEvents,
}).make({
  init: ({ props }) => ({ editing: false, draft: props.value }),
  onPropsChange: (props, prev) => (props.value === prev.value ? undefined : ModalMessage.Reset({ value: props.value })),
  update: {
    Edit: ($, { value }) => $.evolve({ draft: value }),
    Reset: ($, { value }) => ($.props.editing ?? $.model.editing ? $.model : $.evolve({ draft: value })),
    StartEdit: ($) => $.evolve({ editing: true, draft: $.props.value }).emit(ModalEvents.EditingChanged({ editing: true })),
    StopEdit: ($) =>
      $.evolve({ editing: false, draft: $.props.value }).emit(ModalEvents.EditingChanged({ editing: false })),
    Confirm: ($) =>
      $.evolve({ editing: false, draft: $.props.value }).emit(
        ModalEvents.EditingChanged({ editing: false }),
        ModalEvents.Changed({ value: $.model.draft }),
      ),
    Close: ($) =>
      $.evolve({ editing: false, draft: $.props.value }).emit(
        ModalEvents.OpenChanged({ open: false }),
        ModalEvents.EditingChanged({ editing: false }),
      ),
  },
  view: (h, model) => {
    const p = h.props
    const editing = p.editing ?? model.editing
    const t = p.text ?? {}
    const height = typeof p.height === 'number' ? `${p.height}px` : (p.height ?? '75vh')
    const editor = p.mobile
      ? h.div
          .class('lobe-chat-message-modal__editor lobe-message-input-editor')
          .children(
            TextArea(h, {
              value: model.draft,
              autoSize: true,
              placeholder: p.placeholder,
              onUpdate: ({ value }) => ModalMessage.Edit({ value }),
            }),
          )
      : CodeEditor(h, {
          value: model.draft,
          language: p.language ?? 'markdown',
          placeholder: p.placeholder,
          ariaLabel: t.title ?? p.placeholder ?? 'Message',
          variant: 'borderless',
          autoFocus: true,
          className: 'lobe-chat-message-modal__editor lobe-message-input-editor',
          onValueChange: (value) => ModalMessage.Edit({ value }),
        })
    const actions = Flexbox(h.div, { direction: 'horizontal-reverse', gap: 8 })
      .class('lobe-chat-message-modal__actions')
      .children(
        Button(h, { label: t.confirm ?? 'Confirm', variant: 'primary', onPress: ModalMessage.Confirm() }).class(
          'lobe-chat-message-modal__confirm',
        ),
        Button(h, { label: t.cancel ?? 'Cancel', onPress: ModalMessage.StopEdit() }).class(
          'lobe-chat-message-modal__cancel',
        ),
      )
    return h.div.class('lobe-chat-message-modal', p.className).children(
      Modal.render(h, {
        open: p.open,
        title: t.title ?? '',
        onClose: ModalMessage.Close(),
        width: 'min(800px, calc(100vw - 32px))',
        content: [
          h.div
            .class('lobe-chat-message-modal__body')
            .style({ maxHeight: height })
            .children(
              editing && editor,
              !editing && h.slots.extra,
              !editing && Markdown(h, { children: String(p.value || p.placeholder || ''), variant: 'chat' }),
            ),
        ],
        ...(editing
          ? { footer: [actions] }
          : p.footer
            ? { footer: [h.slots.footer] }
            : { onOk: ModalMessage.StartEdit(), okText: t.edit ?? 'Edit', cancelText: t.cancel ?? 'Cancel' }),
      }),
    )
  },
})

export interface MessageModalProps<Msg> {
  readonly key?: string
  /** Owned by the parent: closing sends `onOpenChange(false)`. */
  readonly open: boolean
  /** Leave out to let the modal keep its own editing state. */
  readonly editing?: boolean
  readonly value: string
  readonly placeholder?: string
  readonly language?: string
  readonly height?: number | string
  readonly mobile?: boolean
  readonly text?: { readonly cancel?: string; readonly confirm?: string; readonly edit?: string; readonly title?: string }
  /** Shown above the Markdown while reading. */
  readonly extra?: View.Input<Msg>
  /** Replaces the Edit and Cancel buttons while reading. */
  readonly footer?: View.Input<Msg>
  readonly className?: string
  readonly onOpenChange?: (open: boolean) => NoInfer<Msg>
  readonly onEditingChange?: (editing: boolean) => NoInfer<Msg>
  readonly onChange?: (value: string) => NoInfer<Msg>
}

/** Lobe `MessageModal`: reads a message as Markdown in a dialog, with an Edit mode. */
export function MessageModal<Msg>(h: Html.H<Msg>, o: MessageModalProps<Msg>) {
  const { key, extra, footer, onOpenChange, onEditingChange, onChange, ...props } = o
  return Viewer<Msg, never, { extra: View.Input<Msg>; footer: View.Input<Msg> }>(h, {
    key,
    props: { ...props, footer: present(footer) },
    slots: { extra: extra ?? null, footer: footer ?? null },
    onEmit: {
      OpenChanged: ({ open }) => onOpenChange?.(open),
      EditingChanged: ({ editing }) => onEditingChange?.(editing),
      Changed: ({ value }) => onChange?.(value),
    },
  })
}

// ---------------------------------------------------------------------------
// EditableMessage
// ---------------------------------------------------------------------------

type MarkdownOptions<Msg> = Omit<MarkdownProps<Msg>, 'children' | 'className' | 'style'>

export interface EditableMessageProps<Msg> {
  /** Keys the draft editor and the streaming Markdown; siblings need distinct keys. */
  readonly key?: string
  readonly value: string
  /** Owned by the parent. Confirming sends `onChange` and then `onEditingChange(false)`. */
  readonly editing?: boolean
  readonly onEditingChange?: (editing: boolean) => NoInfer<Msg>
  readonly onChange?: (value: string) => NoInfer<Msg>
  /** Shows the message in a MessageModal instead of editing it in place. */
  readonly openModal?: boolean
  readonly onOpenChange?: (open: boolean) => NoInfer<Msg>
  readonly placeholder?: string
  readonly showEditWhenEmpty?: boolean
  readonly text?: MessageModalProps<Msg>['text']
  readonly language?: string
  readonly height?: number | string
  readonly variant?: 'borderless' | 'filled' | 'outlined'
  readonly editButtonSize?: 'small' | 'middle' | 'large'
  readonly fontSize?: number
  readonly mobile?: boolean
  readonly markdownProps?: MarkdownOptions<Msg>
  readonly model?: { readonly extra?: View.Input<Msg>; readonly footer?: View.Input<Msg> }
  readonly className?: string
  readonly classNames?: { readonly input?: string; readonly markdown?: string; readonly editor?: string }
  readonly style?: Html.Style
  readonly styles?: { readonly markdown?: Html.Style }
}

/** Lobe `EditableMessage`: Markdown while reading, a MessageInput while `editing`. */
export function EditableMessage<Msg>(h: Html.H<Msg>, o: EditableMessageProps<Msg>) {
  const { value, editing = false, openModal = false, placeholder, height, onEditingChange } = o
  const input = messageInput(
    h,
    {
      key: o.key && `${o.key}-input`,
      defaultValue: value,
      shortcut: true,
      placeholder,
      language: o.language,
      variant: o.variant,
      height,
      editButtonSize: o.editButtonSize,
      mobile: o.mobile,
      text: o.text,
      className: Html.classNames('lobe-chat-editable-message', o.className, o.classNames?.input),
      editorClassName: o.classNames?.editor,
      onConfirm: o.onChange,
    },
    onEditingChange?.(false),
  )
  if (!value && o.showEditWhenEmpty) return input
  const markdown = Markdown(h, {
    variant: 'chat',
    ...o.markdownProps,
    key: o.key,
    fontSize: o.fontSize ?? o.markdownProps?.fontSize,
    className: Html.classNames('lobe-chat-editable-message', o.className, o.classNames?.markdown),
    style: { height: height === 'auto' ? 'unset' : typeof height === 'number' ? `${height}px` : height, ...o.style, ...o.styles?.markdown },
    children: value || placeholder || '',
  })
  return [
    !openModal && editing ? input : markdown,
    openModal &&
      MessageModal(h, {
        key: o.key && `${o.key}-modal`,
        open: true,
        editing,
        value,
        placeholder,
        language: o.language,
        height,
        mobile: o.mobile,
        text: o.text,
        extra: o.model?.extra,
        footer: o.model?.footer,
        onChange: o.onChange,
        onEditingChange,
        onOpenChange: o.onOpenChange,
      }),
  ]
}

// ---------------------------------------------------------------------------
// ChatItem
// ---------------------------------------------------------------------------

// Lobe measures the message against its column: actions sit beside a narrow bubble and below a wide one.
const Layout = Mount.makeStream(
  'ChatItem.Layout',
  { args: { wrap: Schema.Number } },
  (box: HTMLElement, _initial, changes) =>
    changes.pipe(
      Stream.switchMap(({ wrap }) =>
        Stream.callback<never>(() =>
          Effect.acquireRelease(
            Effect.sync(() => {
              const content = box.firstElementChild as HTMLElement | null
              const column = box.parentElement
              const measure = () => {
                if (!content || !column) return
                const vertical = content.scrollWidth + wrap > column.clientWidth
                box.setAttribute('data-layout', vertical ? 'vertical' : 'horizontal')
              }
              const observer = new ResizeObserver(measure)
              if (content) observer.observe(content)
              if (column) observer.observe(column)
              measure()
              return observer
            }),
            (observer) => Effect.sync(() => observer.disconnect()),
          ),
        ),
      ),
    ),
)

const pad = (n: number) => String(n).padStart(2, '0')
/** Lobe's `formatTime`: the clock today, the date this year, the full date otherwise. */
function formatChatTime(time: number, now: number = Date.now()) {
  const t = new Date(time)
  const n = new Date(now)
  const clock = `${pad(t.getHours())}:${pad(t.getMinutes())}:${pad(t.getSeconds())}`
  const day = `${pad(t.getMonth() + 1)}-${pad(t.getDate())}`
  if (t.getFullYear() !== n.getFullYear()) return `${t.getFullYear()}-${day} ${clock}`
  return t.getMonth() === n.getMonth() && t.getDate() === n.getDate() ? clock : `${day} ${clock}`
}

const imageLike = (avatar: string | undefined) =>
  !!avatar && ['/', 'http', 'data:'].some((prefix) => avatar.startsWith(prefix))

export interface ChatItemProps<Msg, R = never> {
  /** Keys the streaming Markdown and the draft editor; list items use the message id. */
  readonly key?: string
  readonly avatar: ChatMetaData
  /** Markdown source. Pass the whole text received so far while it streams. */
  readonly message?: string
  /** Shown while `message` is empty, `...` by default. */
  readonly placeholderMessage?: string
  readonly placement?: 'left' | 'right'
  readonly variant?: 'bubble' | 'docs'
  readonly primary?: boolean
  /** Marks the item busy and spins a badge on the avatar, as while a reply streams. */
  readonly loading?: boolean
  readonly showTitle?: boolean
  readonly showAvatar?: boolean
  readonly avatarSize?: number
  readonly onAvatarClick?: NoInfer<Msg>
  readonly time?: number
  /** The clock `time` is compared with; the current time by default. */
  readonly now?: number
  readonly titleAddon?: View.Input<Msg, R>
  readonly avatarAddon?: View.Input<Msg, R>
  /** Between the title and the message, such as a reasoning panel. */
  readonly aboveMessage?: View.Input<Msg, R>
  /** Below the message row, such as follow-up suggestions. */
  readonly belowMessage?: View.Input<Msg, R>
  /** Inside the bubble after the text, such as tool calls or citations. */
  readonly messageExtra?: View.Input<Msg, R>
  readonly actions?: View.Input<Msg, R>
  /** Width the actions need beside the bubble before they wrap below it. */
  readonly actionsWrapWidth?: number
  readonly editing?: boolean
  readonly onChange?: (value: string) => NoInfer<Msg>
  readonly onEditingChange?: (editing: boolean) => NoInfer<Msg>
  readonly text?: MessageModalProps<Msg>['text']
  readonly error?: ChatItemError<Msg>
  readonly errorMessage?: View.Input<Msg, R>
  readonly fontSize?: number
  readonly markdownProps?: MarkdownOptions<Msg>
  /** Wraps or replaces the rendered message, for example to add a tool-call card around it. */
  readonly renderMessage?: (content: View.Input<Msg>) => View.Input<Msg, R>
  readonly onDoubleClick?: (event: Html.PointerPayload) => NoInfer<Msg> | undefined
  /** Lobe's mobile layout: 32px avatar, tighter gaps and the message editors' mobile mode. */
  readonly mobile?: boolean
  readonly className?: string
  readonly style?: Html.Style
}

function errorContent<Msg, R>(h: Html.H<Msg>, error: ChatItemError<Msg>, message: View.Input<Msg, R> | undefined) {
  return Flexbox(h.div, { width: '100%' })
    .class(c.item.error, 'lobe-chat-chat-item__error')
    .children(
      present(message)
        ? // Lobe's Alert `extra`: a "Show Details" disclosure joined to the alert.
          h.div
            .class('lobe-chat-chat-item__error-box')
            .attr('data-alert-type', error.type ?? 'error')
            .children(
              Alert(h, { type: error.type ?? 'error', title: error.title ?? '', description: error.description }),
              h.details
                .class('lobe-chat-chat-item__error-extra')
                .children(
                  h.summary.children(Icon(h, { icon: chevronIcon, size: 14 }), h.span('Show Details')),
                  h.div.class('lobe-chat-chat-item__error-detail').children(message),
                ),
            )
        : Alert(h, { type: error.type ?? 'error', title: error.title ?? '', description: error.description }),
    )
}

/**
 * Lobe `ChatItem`: one message with its avatar, title, time, actions and states. The parent owns
 * `editing`; with an `error` and no text it shows only the error.
 */
export function ChatItem<Msg, R = never>(h: Html.H<Msg>, o: ChatItemProps<Msg, R>) {
  const placement = o.placement ?? 'left'
  const variant = o.variant ?? 'bubble'
  const left = placement === 'left'
  const bubble = variant === 'bubble'
  const showAvatar = o.showAvatar ?? true
  const avatarSize = o.mobile ? 32 : (o.avatarSize ?? 40)
  const placeholder = o.placeholderMessage ?? '...'
  const { avatar, editing, loading, error, message } = o
  const align = left ? 'flex-start' : 'flex-end'

  const avatarBox = h.div
    .class(o.showTitle ? c.item.avatarWithTitle : c.item.avatar, 'lobe-chat-chat-item__avatar')
    .style({ '--chat-item-avatar-size': `${avatarSize}px` })
    .children(
      (o.onAvatarClick === undefined ? h.div : h.button.attr('type', 'button').on('click', o.onAvatarClick))
        .class('lobe-chat-chat-item__avatar-face')
        .children(
          Avatar(h, {
            avatar: avatar.avatar,
            title: avatar.title,
            alt: avatar.title || 'avatar',
            background: avatar.backgroundColor,
            size: avatarSize,
            fallback: avatar.avatar && !imageLike(avatar.avatar) ? 'text' : 'initials',
          }),
        ),
      loading &&
        Flexbox(h.div, { align: 'center', justify: 'center', width: 16, height: 16 })
          .class(left ? c.item.loadingLeft : c.item.loadingRight, 'lobe-chat-chat-item__loading')
          .children(Icon(h, { icon: loader, spin: true, size: { size: 12, strokeWidth: 3 } })),
    )
  const avatarNode = present(o.avatarAddon)
    ? Flexbox(h.div, { align: 'center', gap: 8, width: 'var(--chat-item-avatar-size, 40px)' })
        .class('lobe-chat-chat-item__avatar-group')
        .children(avatarBox, o.avatarAddon)
    : avatarBox

  const title = Flexbox(h.div, { align: 'center', direction: left ? 'horizontal' : 'horizontal-reverse', gap: 4 })
    .class(left ? c.item.nameLeft : c.item.nameRight, 'lobe-chat-chat-item__title')
    .children(
      o.showTitle && (avatar.title || 'untitled'),
      o.showTitle && o.titleAddon,
      o.time !== undefined &&
        h.time
          .class('lobe-chat-chat-item__time')
          .attr('datetime', new Date(o.time).toISOString())
          .children(formatChatTime(o.time, o.now)),
    )

  const onlyError = error && (!message || message === placeholder)
  const editable = EditableMessage(h, {
    key: o.key,
    value: message ?? '',
    editing,
    fontSize: o.fontSize,
    markdownProps: o.markdownProps,
    editButtonSize: 'small',
    classNames: { input: c.item.editingInput },
    openModal: o.mobile ? editing : undefined,
    mobile: o.mobile,
    text: o.text,
    onChange: o.onChange,
    onEditingChange: o.onEditingChange,
    onOpenChange: o.onEditingChange && ((open) => o.onEditingChange!(open)),
  })
  const messageBox = Flexbox(h.div, {
    paddingBlock: editing ? '8px 12px' : bubble ? 8 : '6px 0',
    paddingInline: editing || bubble ? 12 : 0,
    width: editing ? '100%' : undefined,
  })
    .class(
      editing ? (bubble ? c.item.editingBubble : c.item.editingDocs) : bubble ? c.item.bubble : c.item.plain,
      'lobe-chat-chat-item__message',
    )
    .attr('data-primary', flag(o.primary))
  const content = onlyError
    ? errorContent(h, error, o.errorMessage)
    : (o.onDoubleClick ? messageBox.on('dblclick', o.onDoubleClick) : messageBox).children(
        o.renderMessage ? o.renderMessage(editable) : editable,
        !editing &&
          (error || present(o.messageExtra)) &&
          h.div
            .class('lobe-chat-chat-item__extra')
            .children(error && errorContent(h, error, o.errorMessage), o.messageExtra),
      )

  const row = Flexbox(h.div, { align, gap: 8, width: editing ? '100%' : undefined })
    .class(c.item.content, 'lobe-chat-chat-item__content')
    .onMount(Layout({ wrap: o.actionsWrapWidth ?? 54 }))
    .children(
      Flexbox(h.div, { width: '100%' }).class('lobe-chat-chat-item__bubble').children(content),
      present(o.actions) &&
        Flexbox(h.div, { align: 'flex-start', flex: 'none', justify: left ? 'flex-end' : 'flex-start' })
          .class(
            !bubble && left ? c.item.actionsTop : c.item.actionsBottom,
            'lobe-chat-chat-item__actions',
            editing && 'lobe-chat-item-actions-editing',
          )
          .attr('role', 'menubar')
          .children(o.actions),
    )

  return Flexbox(h.div, {
    direction: left ? 'horizontal' : 'horizontal-reverse',
    gap: o.mobile ? 6 : 12,
    width: '100%',
    style: { '--chat-item-avatar-size': `${avatarSize}px`, ...o.style },
  })
    .class(
      bubble ? c.item.container : c.item.docs,
      'lobe-chat-chat-item lobe-chat-item',
      bubble ? 'lobe-chat-item-bubble' : 'lobe-chat-item-docs',
      o.className,
    )
    .attrs({
      'data-placement': placement,
      'data-variant': variant,
      'data-editing': flag(editing),
      'data-loading': flag(loading),
      'data-error': flag(!!error),
      'aria-busy': loading ? 'true' : undefined,
    })
    .children(
      showAvatar && avatarNode,
      Flexbox(h.div, { align, width: editing ? '100%' : undefined })
        .class(o.time !== undefined ? c.item.bodyWithTime : c.item.body, 'lobe-chat-chat-item__body')
        .children(title, o.aboveMessage, row, o.belowMessage),
      o.mobile && bubble && showAvatar && h.div.class(c.item.spacing, 'lobe-chat-chat-item__spacing').style({ width: '32px' }),
    )
}

// ---------------------------------------------------------------------------
// ChatActionsBar
// ---------------------------------------------------------------------------

export interface ChatActionsBarTexts {
  readonly copy?: string
  readonly delete?: string
  readonly edit?: string
  readonly regenerate?: string
}
const ActionTexts = Schema.optional(
  Schema.Struct({
    copy: Schema.optional(Schema.String),
    delete: Schema.optional(Schema.String),
    edit: Schema.optional(Schema.String),
    regenerate: Schema.optional(Schema.String),
    more: Schema.optional(Schema.String),
    copySuccess: Schema.optional(Schema.String),
  }),
)
const BarMessage = UiSchema.TaggedEnum({
  Clicked: { key: Schema.String },
  SetOpen: { open: Schema.Boolean },
  Copied: { ok: Schema.Boolean },
})
const BarEvents = UiSchema.TaggedEnum({ ActionClicked: { key: Schema.String }, EditRequested: {} })

const writeClipboard = Command.make('ChatList.Copy', { args: { content: Schema.String } }, ({ content }) =>
  Effect.tryPromise(() => navigator.clipboard.writeText(content)).pipe(
    Effect.match({ onSuccess: () => BarMessage.Copied({ ok: true }), onFailure: () => BarMessage.Copied({ ok: false }) }),
  ),
)

const barProps = {
  text: ActionTexts,
  size,
  variant: Schema.optional(Schema.Literals(['filled', 'outlined', 'borderless'])),
  disabled: Schema.optional(Schema.Boolean),
}
type BarProps = Schema.Struct.Type<typeof barProps>

function barView(h: Html.H<typeof BarMessage.Type>, props: BarProps, open: boolean) {
    const t = props.text ?? {}
    const sizeOf = props.size ?? 'small'
    const variant = props.variant ?? 'filled'
    const disabled = props.disabled
    const label = {
      regenerate: t.regenerate || 'Regenerate',
      edit: t.edit || 'Edit',
      copy: t.copy || 'Copy',
      del: t.delete || 'Delete',
    }
    const icons = { regenerate: regenerateIcon, edit: editIcon, copy: copyIcon, del: trashIcon }
    const menu = ['edit', 'copy', 'regenerate', 'del'] as const
    return h.div
      .class(Html.classNames('el-action-group lobe-chat-chat-actions-bar', group[variant], disabled && group.disabled))
      .attrs({ role: 'group', 'data-variant': variant, 'data-horizontal': 'true' })
      .children(
        (['regenerate', 'edit'] as const).map((key) =>
          ActionIcon(h, {
            icon: icons[key],
            label: label[key],
            title: label[key],
            size: sizeOf,
            disabled,
            onClick: BarMessage.Clicked({ key }),
          }).key(key),
        ),
        Menu(h, {
          props: { open, disabled, items: menu.map((key) => ({ value: key, label: label[key] })) },
          onEmit: {
            RequestedOpen: () => BarMessage.SetOpen({ open: true }),
            RequestedClose: () => BarMessage.SetOpen({ open: false }),
            Picked: ({ value }) => BarMessage.Clicked({ key: String(value) }),
            Highlighted: () => undefined,
            RequestedQuery: () => undefined,
            Settled: () => undefined,
          },
          view: (parts) =>
            h.div
              .class('choice-root')
              .children(
                parts.trigger({
                  element: ActionIcon(h, { label: t.more || 'More', icon: moreIcon, size: sizeOf, disabled }),
                }),
                parts.positioner(h.div.class('choice-positioner')).children(
                  parts.popup(h.div.class('choice-popup el-action-menu lobe-chat-chat-actions-bar__menu')).children(
                    menu.flatMap((key) => [
                      key === 'del' && parts.separator(h.div.class('lobe-chat-chat-actions-bar__divider')),
                      parts
                        .item({ element: h.div.class('choice-item'), value: key })
                        .attr('data-danger', flag(key === 'del'))
                        .children(Icon(h, { icon: icons[key], size: 'small' }), h.span(label[key])),
                    ]),
                  ),
                ),
              ),
        }),
      )
}

const ActionsBar = Html.component({
  name: 'ChatActionsBar',
  props: Schema.Struct(barProps),
  model: Schema.Struct({ open: Schema.Boolean }),
  message: BarMessage,
  events: BarEvents,
}).make({
  init: () => ({ open: false }),
  update: {
    SetOpen: ($, { open }) => $.evolve({ open }),
    Clicked: ($, { key }) => $.evolve({ open: false }).emit(BarEvents.ActionClicked({ key })),
    Copied: ($) => $.model,
  },
  view: (h, { open }) => barView(h, h.props, open),
})

// ChatList's bar also copies the message with a toast and asks the list to edit it.
const ListActionsBar = Html.component({
  name: 'ChatListActionsBar',
  props: Schema.Struct({ ...barProps, copyContent: Schema.String, editable: Schema.Boolean }),
  model: Schema.Struct({ open: Schema.Boolean }),
  message: BarMessage,
  events: BarEvents,
}).make({
  init: () => ({ open: false }),
  update: {
    SetOpen: ($, { open }) => $.evolve({ open }),
    Clicked: ($, { key }) => {
      const next = $.evolve({ open: false })
      const step =
        key === 'copy'
          ? next.run(writeClipboard.make({ content: $.props.copyContent }))
          : key === 'edit' && $.props.editable
            ? next.emit(BarEvents.EditRequested())
            : next
      return step.emit(BarEvents.ActionClicked({ key }))
    },
    Copied: ($, { ok }) =>
      $.send(
        ToastProvider,
        ok
          ? toast.success({ id: 'chat-copy', title: $.props.text?.copySuccess || 'Copy Success' })
          : toast.error({ id: 'chat-copy', title: 'Copy failed' }),
      ),
  },
  view: (h, { open }) => barView(h, h.props, open),
})

export interface ChatActionsBarProps<Msg> {
  readonly key?: string
  readonly text?: ChatActionsBarTexts & { readonly more?: string }
  readonly size?: 'small' | 'middle' | 'large'
  readonly variant?: 'filled' | 'outlined' | 'borderless'
  readonly disabled?: boolean
  /** `regenerate`, `edit`, `copy` or `del`, from the buttons or the overflow menu. */
  readonly onActionClick?: (key: string) => NoInfer<Msg>
}

/** Lobe `ChatActionsBar`: Regenerate and Edit, with Edit, Copy, Regenerate and Delete in the menu. */
export function ChatActionsBar<Msg>(h: Html.H<Msg>, o: ChatActionsBarProps<Msg> = {}) {
  const { key, onActionClick, ...props } = o
  return ActionsBar(h, {
    key,
    props,
    onEmit: { ActionClicked: ({ key }) => onActionClick?.(key), EditRequested: () => undefined },
  })
}

// ---------------------------------------------------------------------------
// ChatList
// ---------------------------------------------------------------------------

type ByRole<F> = Readonly<Record<string, F>>
// ChatList draws its own ToastHost, which the default actions bar posts to.
type ListR = Component.Shared.Of<typeof ToastProvider>
const pickRender = <F>(table: ByRole<F> | undefined, role: string) => table?.[role] ?? table?.default

export interface ChatListProps<Msg> {
  readonly data: readonly ChatMessage[]
  readonly variant?: 'bubble' | 'docs'
  readonly showTitle?: boolean
  readonly showAvatar?: boolean
  /** The message being generated: its avatar spins and it is marked busy. */
  readonly loadingId?: string
  /** Owned by the parent. The Edit action and Alt + double-click ask for it. */
  readonly editingId?: string | null
  readonly onEditingChange?: (id: string, editing: boolean) => NoInfer<Msg>
  readonly onMessageChange?: (id: string, content: string) => NoInfer<Msg>
  /** Every action, after the built-in Copy (with a toast) and Edit. */
  readonly onActionsClick?: (action: { readonly key: string }, message: ChatMessage) => NoInfer<Msg>
  readonly onAvatarsClick?: (role: string) => NoInfer<Msg> | undefined
  readonly text?: ChatActionsBarTexts & {
    readonly copySuccess?: string
    readonly history?: string
    readonly confirm?: string
    readonly cancel?: string
  }
  readonly enableHistoryCount?: boolean
  readonly historyCount?: number
  /** Per role, with `default` as the fallback: wraps or replaces the editable message. */
  readonly renderMessages?: ByRole<(message: ChatMessage, editableContent: View.Input<Msg>) => View.Input<Msg>>
  readonly renderMessagesExtra?: ByRole<(message: ChatMessage) => View.Input<Msg>>
  /** Per error type: the Alert's fields, and content shown under it. */
  readonly renderErrorMessages?: ByRole<{
    readonly config?: ChatItemError<Msg>
    readonly Render?: (message: ChatMessage) => View.Input<Msg>
  }>
  readonly renderActions?: ByRole<(message: ChatMessage) => View.Input<Msg>>
  /** Replaces the whole ChatItem for a role. */
  readonly renderItems?: ByRole<(message: ChatMessage, item: ChatItemProps<Msg, ListR>) => View.Input<Msg, ListR>>
  readonly groupNav?: View.Input<Msg>
  readonly markdownProps?: MarkdownOptions<Msg>
  readonly mobile?: boolean
  readonly className?: string
}

/**
 * Lobe `ChatList`: lays out messages as ChatItems, users on the right in bubbles, with the
 * default actions, the history divider and role-based renderers. It hosts its own toasts.
 */
export function ChatList<Msg>(h: Html.H<Msg>, o: ChatListProps<Msg>) {
  const variant = o.variant ?? 'bubble'
  const { data, text } = o
  const items = data.map((item, index) => {
    const editing = o.editingId === item.id
    const errorType = item.error ? String(item.error.type) : undefined
    const errorRender = errorType === undefined ? undefined : pickRender(o.renderErrorMessages, errorType)
    const renderMessage = pickRender(o.renderMessages, item.role)
    const renderExtra = pickRender(o.renderMessagesExtra, item.role)
    const renderActions = pickRender(o.renderActions, item.role)
    const actions = renderActions
      ? renderActions(item)
      : ListActionsBar(h, {
          key: `${item.id}-actions`,
          props: { text, copyContent: item.content, editable: o.onEditingChange !== undefined },
          onEmit: {
            ActionClicked: ({ key }) => o.onActionsClick?.({ key }, item),
            EditRequested: () => o.onEditingChange?.(item.id, true),
          },
        })
    const props: ChatItemProps<Msg, ListR> = {
      key: item.id,
      avatar: item.meta,
      message: item.content,
      placement: variant === 'bubble' && item.role === 'user' ? 'right' : 'left',
      primary: item.role === 'user',
      variant,
      loading: o.loadingId === item.id,
      showTitle: o.showTitle,
      showAvatar: o.showAvatar,
      avatarAddon: o.groupNav,
      time: item.updateAt || item.createAt,
      editing,
      text,
      mobile: o.mobile,
      markdownProps: o.markdownProps,
      actions,
      error: item.error && { title: item.error.message, ...errorRender?.config },
      errorMessage: errorRender?.Render?.(item),
      messageExtra: renderExtra?.(item),
      renderMessage: renderMessage && ((content) => renderMessage(item, content)),
      onAvatarClick: o.onAvatarsClick?.(item.role),
      onChange: o.onMessageChange && ((value) => o.onMessageChange!(item.id, value)),
      onEditingChange: o.onEditingChange && ((on) => o.onEditingChange!(item.id, on)),
      onDoubleClick: ({ alt }) =>
        alt && item.id !== 'default' && !item.error && ['assistant', 'user'].includes(item.role)
          ? o.onEditingChange?.(item.id, true)
          : undefined,
    }
    const renderItem = pickRender(o.renderItems, item.role)
    const historyCount = o.historyCount ?? 0
    const divider =
      o.enableHistoryCount && data.length > historyCount && historyCount === data.length - index + 1
    return h.div
      .key(item.id)
      .class('lobe-chat-chat-list__item')
      .attr('data-id', item.id)
      .children(
        divider &&
          h.div
            .class(c.list.history, 'lobe-chat-chat-list__history-divider')
            .children(
              Divider(h, {
                children: Tag(h, {
                  label: [Icon(h, { icon: timerIcon }), ' ', text?.history || 'History Message'],
                }),
              }),
            ),
        renderItem ? renderItem(item, props) : ChatItem(h, props),
      )
  })
  return ToastHost(h, {
    content: [
      h.div
        .class(c.list.container, 'lobe-chat-chat-list', o.className)
        .attr('data-variant', variant)
        .children(items),
    ],
  })
}

// ---------------------------------------------------------------------------
// EditableMessageList
// ---------------------------------------------------------------------------

const Role = Schema.Literals(['system', 'user', 'assistant', 'function'])
const Llm = Schema.Struct({ role: Role, content: Schema.String })
const ListTexts = Schema.optional(
  Schema.Struct({
    addProps: Schema.optional(Schema.String),
    delete: Schema.optional(Schema.String),
    input: Schema.optional(Schema.String),
    inputPlaceholder: Schema.optional(Schema.String),
    output: Schema.optional(Schema.String),
    outputPlaceholder: Schema.optional(Schema.String),
    system: Schema.optional(Schema.String),
    reset: Schema.optional(Schema.String),
    submit: Schema.optional(Schema.String),
  }),
)
const ListMessage = UiSchema.TaggedEnum({
  Draft: { index: Schema.Number, value: Schema.String },
  Commit: { index: Schema.Number },
  Reset: { index: Schema.Number },
  SetRole: { index: Schema.Number, role: Schema.String },
  Delete: { index: Schema.Number },
  Add: {},
})
const ListEvents = UiSchema.TaggedEnum({ Changed: { messages: Schema.Array(Llm) } })
const isRole = Schema.is(Role)

// Built once: the label names every role picker.
const RolePicker = Select('Role')

const MessageListEditor = Html.component({
  name: 'ChatEditableMessageList',
  props: Schema.Struct({ dataSources: Schema.Array(Llm), disabled: Schema.optional(Schema.Boolean), texts: ListTexts }),
  model: Schema.Struct({ messages: Schema.Array(Llm), drafts: Schema.Array(Schema.String) }),
  message: ListMessage,
  events: ListEvents,
}).make({
  init: ({ props }) => ({ messages: props.dataSources, drafts: props.dataSources.map((m) => m.content) }),
  update: {
    Draft: ($, { index, value }) => $.evolve({ drafts: $.model.drafts.map((d, i) => (i === index ? value : d)) }),
    Reset: ($, { index }) =>
      $.evolve({ drafts: $.model.drafts.map((d, i) => (i === index ? $.model.messages[i].content : d)) }),
    Commit: ($, { index }) => {
      const content = $.model.drafts[index]
      if (content === undefined || content === $.model.messages[index].content) return $.model
      const messages = $.model.messages.map((m, i) => (i === index ? { ...m, content } : m))
      return $.evolve({ messages }).emit(ListEvents.Changed({ messages }))
    },
    SetRole: ($, { index, role }) => {
      if (!isRole(role) || role === $.model.messages[index].role) return $.model
      const messages = $.model.messages.map((m, i) => (i === index ? { ...m, role } : m))
      return $.evolve({ messages }).emit(ListEvents.Changed({ messages }))
    },
    Delete: ($, { index }) => {
      const messages = $.model.messages.filter((_, i) => i !== index)
      return $.evolve({ messages, drafts: $.model.drafts.filter((_, i) => i !== index) }).emit(
        ListEvents.Changed({ messages }),
      )
    },
    Add: ($) => {
      const role = $.model.messages.at(-1)?.role === 'user' ? ('assistant' as const) : ('user' as const)
      const messages = [...$.model.messages, { role, content: '' }]
      return $.evolve({ messages, drafts: [...$.model.drafts, ''] }).emit(ListEvents.Changed({ messages }))
    },
  },
  view: (h, { messages, drafts }) => {
    const t = h.props.texts ?? {}
    const disabled = h.props.disabled ?? false
    const items = [
      { label: t.system ?? 'System', value: 'system' },
      { label: t.input ?? 'Input', value: 'user' },
      { label: t.output ?? 'Output', value: 'assistant' },
    ]
    return Flexbox(h.div, { gap: 12 })
      .class('lobe-chat-editable-message-list')
      .children(
        messages.map((item, index) => {
          const draft = drafts[index] ?? item.content
          const dirty = draft !== item.content
          return Flexbox(h.div, { horizontal: true, align: 'center', gap: 8, width: '100%' })
            .key(`${index}-${item.content}`)
            .class('lobe-chat-editable-message-list__row')
            .children(
              h.div
                .class('lobe-chat-editable-message-list__role')
                .children(
                  RolePicker(h, {
                    key: `role-${index}`,
                    props: { items, value: item.role, disabled },
                    onEmit: { Picked: ({ value }) => ListMessage.SetRole({ index, role: value }) },
                  }),
                ),
              h.div
                .class('lobe-chat-editable-message-list__content')
                .attr('data-dirty', flag(dirty))
                .children(
                  h.input
                    .class('lobe-chat-editable-message-list__input')
                    .attrs({
                      'aria-label': `${items.find((i) => i.value === item.role)?.label ?? item.role} ${index + 1}`,
                      placeholder: item.role === 'user' ? (t.inputPlaceholder ?? 'Please enter sample input content') : (t.outputPlaceholder ?? 'Please enter sample output content'),
                    })
                    .disabled(disabled)
                    .value(draft)
                    .on('input', ({ value }) => ListMessage.Draft({ index, value }))
                    .on(
                      'keydown',
                      ({ key, shift, composing }) =>
                        key === 'Enter' && !shift && !composing ? ListMessage.Commit({ index }) : undefined,
                      { preventDefault: true },
                    ),
                  dirty &&
                    h.span
                      .class('lobe-chat-editable-message-list__suffix')
                      .children(
                        ActionIcon(h, { icon: resetIcon, size: 'small', label: t.reset ?? 'Reset', title: t.reset ?? 'Reset', onClick: ListMessage.Reset({ index }) }),
                        ActionIcon(h, { icon: saveIcon, size: 'small', label: t.submit ?? 'Submit', title: t.submit ?? 'Submit', onClick: ListMessage.Commit({ index }) }),
                      ),
                ),
              ActionIcon(h, {
                icon: trashIcon,
                label: t.delete ?? 'Delete',
                title: t.delete ?? 'Delete',
                disabled,
                onClick: ListMessage.Delete({ index }),
              }).class('lobe-chat-editable-message-list__delete'),
            )
        }),
        Button(h, { label: t.addProps ?? 'Add Props', icon: plusIcon, block: true, disabled, onPress: ListMessage.Add() }).class(
          'lobe-chat-editable-message-list__add',
        ),
      )
  },
})

export interface EditableMessageListProps<Msg> {
  readonly key?: string
  /** The starting messages; the list keeps its own copy and reports each change. */
  readonly dataSources: readonly LLMMessage[]
  readonly disabled?: boolean
  readonly texts?: {
    readonly addProps?: string
    readonly delete?: string
    readonly input?: string
    readonly inputPlaceholder?: string
    readonly output?: string
    readonly outputPlaceholder?: string
    readonly system?: string
    readonly reset?: string
    readonly submit?: string
  }
  readonly onChange?: (messages: readonly LLMMessage[]) => NoInfer<Msg>
}

/**
 * Lobe `EditableMessageList`: few-shot examples as role and content rows. A content edit is kept
 * as a draft until Enter or Save; role changes, deletes and additions apply at once.
 */
export function EditableMessageList<Msg>(h: Html.H<Msg>, o: EditableMessageListProps<Msg>) {
  const { key, onChange, ...props } = o
  return MessageListEditor(h, { key, props, onEmit: { Changed: ({ messages }) => onChange?.(messages) } })
}

// ---------------------------------------------------------------------------
// TokenTag
// ---------------------------------------------------------------------------

const integer = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })

export interface TokenTagProps<Msg> {
  readonly value: number
  readonly maxValue: number
  readonly mode?: 'remained' | 'used'
  /** Adds the remaining or used count as the native tooltip. */
  readonly showInfo?: boolean
  readonly size?: number
  readonly text?: { readonly overload?: string; readonly remained?: string; readonly used?: string }
  /** Accessible name; the tooltip text or "Tokens" by default. */
  readonly label?: string
  readonly onClick?: NoInfer<Msg>
  readonly className?: string
}

/** Lobe `TokenTag`: a ring for a token budget, warning at 70% and red at 90%. */
export function TokenTag<Msg>(h: Html.H<Msg>, o: TokenTagProps<Msg>) {
  const { value, maxValue, mode = 'remained', size: px = 20 } = o
  const left = maxValue - value
  const ratio = maxValue > 0 ? value / maxValue : 1
  const status = ratio < 0.7 ? 'normal' : ratio < 0.9 ? 'low' : 'overload'
  const title =
    left > 0
      ? mode === 'remained'
        ? `${o.text?.remained ?? 'Remained'} ${integer.format(left)}`
        : `${o.text?.used ?? 'Used'} ${integer.format(value)}`
      : (o.text?.overload ?? 'Overload')
  // Lobe's circle Progress: a 6% stroke on a 100-unit box, starting at the top.
  const r = 47
  const length = 2 * Math.PI * r
  const shown = Math.min(1, Math.max(0, ratio))
  const button = h.button
    .class('el-action-icon lobe-chat-token-tag', o.className)
    .attrs({
      type: 'button',
      title: o.showInfo ? title : undefined,
      'aria-label': o.label ?? (o.showInfo ? title : 'Tokens'),
      'aria-description': o.showInfo ? undefined : title,
      'data-size': 'small',
      'data-variant': 'borderless',
      'data-mode': mode,
      'data-status': status,
    })
    // Lobe's ActionIcon with a numeric size: a 1.8× square with a sixth as its radius.
    .style({ width: `${px * 1.8}px`, height: `${px * 1.8}px`, borderRadius: `${Math.floor((px * 1.8) / 6)}px` })
  return (o.onClick === undefined ? button : button.on('click', o.onClick)).children(
    h.svg
      .class('lobe-chat-token-tag__progress')
      .attrs({ width: `${px}`, height: `${px}`, viewBox: '0 0 100 100', 'aria-hidden': 'true' })
      .children(
        h.circle.class('lobe-chat-token-tag__track').attrs({ cx: '50', cy: '50', r: `${r}`, fill: 'none', 'stroke-width': '6' }),
        h.circle.class('lobe-chat-token-tag__bar').attrs({
          cx: '50',
          cy: '50',
          r: `${r}`,
          fill: 'none',
          'stroke-width': '6',
          'stroke-linecap': 'round',
          'stroke-dasharray': `${length * shown} ${length}`,
          transform: 'rotate(-90 50 50)',
        }),
      ),
  )
}
