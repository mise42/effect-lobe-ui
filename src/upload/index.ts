import { Effect, Schema } from 'effect'
import { Command, UiSchema, View } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { FileDrop } from 'effect/ui/kit'
import { classes } from '../../lib/styles/upload'
import { Icon } from '../actions/index'

type BeforeUpload = (file: File, files: readonly File[]) => boolean | void | Promise<boolean | void>
const Props = Schema.Struct({
  accept: Schema.optional(Schema.String),
  beforeUpload: Schema.optional(Schema.declare((v): v is BeforeUpload => typeof v === 'function')),
  directory: Schema.optional(Schema.Boolean),
  disabled: Schema.optional(Schema.Boolean),
  dragger: Schema.optional(Schema.Boolean),
  maxCount: Schema.optional(Schema.Number),
  multiple: Schema.optional(Schema.Boolean),
  openFileDialogOnClick: Schema.optional(Schema.Boolean),
})
const FileValue = Schema.declare((v): v is File => typeof File !== 'undefined' && v instanceof File)
const files = Schema.Array(FileValue)
const Events = UiSchema.TaggedEnum({ Files: { files }, Change: { file: FileValue, fileList: files } })
const Message = UiSchema.TaggedEnum({ Selected: { files }, Accepted: { files } })

// Lobe checks each file in order, then caps the survivors, not the original selection.
const Check = Command.make(
  'effect-lobe-ui/Upload.check',
  {
    args: {
      files,
      accept: Props.fields.accept,
      beforeUpload: Props.fields.beforeUpload,
      maxCount: Props.fields.maxCount,
    },
  },
  ({ files, accept, beforeUpload, maxCount }) =>
    Effect.promise(async () => {
      const tokens = accept
        ?.toLowerCase()
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
      const batch = tokens?.length
        ? files.filter((file) =>
            tokens.some((t) => {
              if (t.startsWith('.')) return file.name.toLowerCase().endsWith(t)
              const mime = file.type.toLowerCase()
              return t.endsWith('/*') ? mime.startsWith(t.slice(0, -1)) : mime === t
            }),
          )
        : files
      const accepted: File[] = []
      for (const file of batch) {
        try {
          if (!beforeUpload || (await beforeUpload(file, batch)) !== false) accepted.push(file)
        } catch {
          // A failed check rejects only this file.
        }
      }
      return Message.Accepted({ files: maxCount ? accepted.slice(0, maxCount) : accepted })
    }),
)

const Picker = Html.component({
  name: 'Upload',
  props: Props,
  slots: ['content'],
  model: Schema.Struct({}),
  message: Message,
  events: Events,
  restore: false,
}).make({
  init: () => ({}),
  update: {
    Selected: ($, { files }) => {
      const { disabled, accept, beforeUpload, maxCount } = $.props
      return disabled || !files.length
        ? $.model
        : $.run(Check.make({ files, accept, beforeUpload, maxCount }))
    },
    Accepted: ($, { files }) =>
      !files.length
        ? $.model
        : $.emit(Events.Files({ files }), ...files.map((file) => Events.Change({ file, fileList: files }))),
  },
  view: (h) => {
    const { accept, disabled, multiple, directory, dragger, openFileDialogOnClick = true } = h.props
    return FileDrop(h, {
      props: {
        disabled,
        multiple,
        accept: accept
          ?.split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      },
      onEmit: {
        Picked: ({ files }) => Message.Selected({ files }),
        // Lobe's multiple only controls the dialog. A multi-file drop still goes through accept.
        Rejected: ({ reason, files }) =>
          reason === 'too-many-files' ? Message.Selected({ files }) : undefined,
      },
      view: (drop) => {
        const attrs = {
          'aria-disabled': disabled ? 'true' : 'false',
          'data-dragger': dragger ? '' : undefined,
        } as const
        const css = Html.classNames(
          'lobe-upload',
          dragger ? 'lobe-upload-dragger' : undefined,
          dragger ? (drop.dragOver ? classes.over : classes.dragger) : classes.trigger,
        )
        // HtmlFiles.pick has no directory option. A label keeps the native directory picker accessible.
        if (directory && openFileDialogOnClick) {
          const label = h.label.class(css).attrs(attrs)
          return (dragger ? drop.root(label) : label).children(
            h.input
              .class('lobe-upload__input')
              .attrs({ type: 'file', webkitdirectory: '', accept, multiple: multiple ? '' : undefined })
              .disabled(!!disabled)
              .value('')
              .on('change', ({ files }) => Message.Selected({ files })),
            h.slots.content,
          )
        }
        // Keep existing focus on temporary disable. FileDrop still guards clicks and drops.
        const button = openFileDialogOnClick
          ? drop.trigger(h.button).disabled(false)
          : h.button.attr('type', 'button')
        return (dragger ? drop.root(button) : button)
          .attrs({ ...attrs, tabindex: disabled ? '-1' : '0' })
          .class(css)
          .children(h.slots.content)
      },
    })
  },
})

export type UploadChangeInfo = { readonly file: File; readonly fileList: readonly File[] }
export type UploadProps<Msg> = typeof Props.Type & {
  readonly children?: View.Content<Msg> | string
  readonly title?: View.Content<Msg> | string
  readonly description?: View.Content<Msg> | string
  readonly onFiles?: (files: readonly File[]) => NoInfer<Msg>
  readonly onChange?: (info: UploadChangeInfo) => NoInfer<Msg>
}

export function Upload<Msg>(h: Html.H<Msg>, options: UploadProps<Msg>) {
  const { children, title, description, onFiles, onChange, ...props } = options
  const content =
    children ??
    (props.dragger
      ? [
          Icon(h, {
            className: `lobe-upload__icon ${classes.icon}`,
            size: 24,
            icon: [['path', { d: 'M12 3v12m5-7-5-5-5 5M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' }]],
          }),
          h.b
            .class(`lobe-upload__title ${classes.title}`)
            .children(title ?? 'Click or drag file to this area to upload'),
          description &&
            h.span.class(`lobe-upload__description ${classes.description}`).children(description),
        ]
      : null)
  const slot = View.toNode<Msg, never>(h.span.style({ display: 'contents' }).children(content))
  return Picker<Msg, never, { content: View.Node<Msg> }>(h, {
    props,
    slots: { content: slot },
    onEmit: {
      Files: ({ files }) => onFiles?.(files),
      Change: ({ file, fileList }) => onChange?.({ file, fileList }),
    },
  })
}

export function UploadDragger<Msg>(h: Html.H<Msg>, options: UploadProps<Msg>) {
  return Upload<Msg>(h, { dragger: true, ...options })
}
