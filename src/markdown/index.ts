import { Option, Schema } from 'effect'
import { UiSchema, type View } from 'effect/ui'
import { Html, Markdown as Md, MarkdownParser } from 'effect/ui/html'
import { classes } from '../../lib/styles/markdown'

export interface MarkdownProps<Msg = never, R = never> {
  /** Pass the entire text received so far on each update. */
  readonly children: string
  readonly key?: string
  readonly animated?: boolean
  readonly enableStream?: boolean
  readonly views?: Partial<[Msg, R] extends [never, never] ? Md.DefaultViews : Md.Views<Msg, R>>
  readonly className?: string
  readonly style?: Html.Style
  readonly variant?: 'default' | 'chat'
  readonly fontSize?: number
  readonly lineHeight?: number
  readonly headerMultiple?: number
  readonly marginMultiple?: number
  readonly borderRadius?: number
}

const Message = UiSchema.TaggedEnum({ Changed: { start: Schema.Number } })
const Stream = Html.component({
  name: 'MarkdownFade',
  props: Schema.Struct({ text: Schema.String }),
  model: Schema.Struct({ start: Schema.Number }),
  message: Message,
}).make({
  init: ({ props }) => ({ start: props.text.length }),
  onPropsChange: ({ text }, prev) =>
    Message.Changed({ start: text.startsWith(prev.text) ? prev.text.length : text.length }),
  update: { Changed: ($, { start }) => $.evolve({ start }) },
  parts: (_, model) => model,
})

export function Markdown<Msg, R = never>(
  h: Html.H<Msg>,
  props: MarkdownProps<Msg, R> & { animated?: false },
): Html.Element<Msg, R, Html.EventsOf<'div'>, HTMLDivElement, 'div'>
export function Markdown<Msg, R = never>(h: Html.H<Msg>, props: MarkdownProps<Msg, R>): View.Content<Msg, R>
export function Markdown<Msg, R = never>(h: Html.H<Msg>, props: MarkdownProps<Msg, R>) {
  if (!props.animated || props.enableStream === false || props.views?.Text) return render(h, props)
  return Stream(h, {
    key: props.key,
    props: { text: props.children },
    view: ({ start }) => render(h, props, start),
  })
}

function render<Msg, R>(h: Html.H<Msg>, props: MarkdownProps<Msg, R>, start = props.children.length) {
  const {
    children,
    variant = 'default',
    fontSize,
    lineHeight,
    headerMultiple,
    marginMultiple,
    borderRadius,
  } = props
  // Unknown directives must remain visible, even while a streamed block is incomplete.
  const { document } = MarkdownParser.parseMarkdownLenient(children, { islands: {} })
  // Effect's Text nodes have no offsets. Consume the old source in order,
  // skipping delimiters and escapes even when a link or emphasis just closed.
  let cursor = 0
  return Md.view<Msg, R>(h, document, {
    views: {
      Text: (h, { value }) => {
        if (start === children.length) return value
        let split = 0
        while (cursor < start && split < value.length) {
          if (children[cursor++] === value[split]) split++
        }
        if (split === value.length) return value
        return h.span.children(
          value.slice(0, split),
          h.span.key(String(start)).class('el-markdown-fade').children(value.slice(split)),
        )
      },
      Link: (h, { url, title }, content) => {
        const external = /^https?:/i.test(url)
        return h.a
          .attrs({
            href: url,
            title: Option.getOrUndefined(title),
            target: external ? '_blank' : undefined,
            rel: external ? 'noopener noreferrer' : undefined,
          })
          .children(content)
      },
      CodeBlock: (h, { language, value }) =>
        h.pre.children(
          h.code.class(Option.isSome(language) ? `language-${language.value}` : '').children(value),
        ),
      ListItem: (h, { checked }, blocks) =>
        Option.isSome(checked)
          ? h.li
              .class('task-list-item')
              .children(h.input.attr('type', 'checkbox').disabled(true).checked(checked.value), blocks)
          : h.li.children(blocks),
      ...props.views,
    },
  })
    .class(classes.root, variant === 'chat' && classes.chat, props.className)
    .attrs({ 'data-code-type': 'markdown', 'data-variant': variant })
    .style({
      '--lobe-markdown-font-size': fontSize === undefined ? undefined : `${fontSize}px`,
      '--lobe-markdown-line-height': lineHeight?.toString(),
      '--lobe-markdown-header-multiple': headerMultiple?.toString(),
      '--lobe-markdown-margin-multiple': marginMultiple?.toString(),
      '--lobe-markdown-border-radius': borderRadius?.toString(),
      ...props.style,
    })
}
