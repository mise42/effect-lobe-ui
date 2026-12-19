// Lobe UI 6.31 Snippet (MIT, see LICENSE.lobe-ui).
import { Effect, Stream } from 'effect'
import { Mount } from 'effect/ui'
import type { Html } from 'effect/ui/html'
import { CopyButton } from '../copy-button/index'
import { Flexbox, type FlexboxOptions } from '../layout/index'

export interface SnippetProps extends FlexboxOptions {
  readonly key?: string
  readonly children: string
  readonly className?: string
  readonly prefix?: string
  readonly copyable?: boolean
  readonly language?: string
  readonly shadow?: boolean
  readonly spotlight?: boolean
  readonly variant?: 'filled' | 'outlined' | 'borderless'
}

const track = Mount.makeStream('Snippet.Spotlight', {}, (light: HTMLElement) =>
  Stream.callback<never>(() => {
    const root = light.parentElement!
    const move = (event: PointerEvent) => {
      const rect = light.getBoundingClientRect()
      light.style.setProperty('--spotlight-x', `${event.clientX - rect.left}px`)
      light.style.setProperty('--spotlight-y', `${event.clientY - rect.top}px`)
    }
    root.addEventListener('pointermove', move)
    return Effect.addFinalizer(() => Effect.sync(() => root.removeEventListener('pointermove', move)))
  }),
)

// Keep all tokens as text nodes. Unsupported grammars use the plain code fallback.
function highlight<Msg>(h: Html.H<Msg>, text: string, language: string) {
  const shell = /^(bash|sh|shell|zsh)$/i.test(language)
  if (!shell && !/^(js|jsx|ts|tsx|javascript|typescript|json)$/i.test(language)) return [text]
  const pattern = shell
    ? /(^[\w.-]+|#.*|"(?:\\.|[^"\\])*"|'[^']*'|\$\w+|[|&;]+)/gm
    : /(\/\/.*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b(?:const|let|var|function|import|export|from|return|true|false|null|\d+(?:\.\d+)?)\b|\b\w+(?=\()|[=+*/:;,.(){}[\]<>-]+)/g
  return text.split(pattern).map((token, i) => {
    if (i % 2 === 0) return token
    if (/^(#|\/\/)/.test(token))
      return h.i.style({ color: 'var(--lobe-color-text-quaternary)' }).children(token)
    const paint = (color: string) => h.span.style({ color: `var(--lobe-${color})` }).children(token)
    if (/^["'`]/.test(token)) return paint('color-success')
    if (shell && /^[\w.-]/.test(token)) return paint('geekblue-10')
    if (/^\d/.test(token)) return paint('volcano-10')
    if (/^(const|let|var|function|true|false)$/.test(token)) return paint('purple-10')
    if (/^(import|export|from|return|null)$/.test(token)) return paint('color-info')
    return paint(/^\w/.test(token) ? 'geekblue-10' : 'color-info')
  })
}

export function Snippet<Msg>(h: Html.H<Msg>, options: SnippetProps) {
  const {
    children,
    prefix,
    language = 'tsx',
    copyable = true,
    variant = 'filled',
    shadow,
    spotlight,
    className,
    key,
    ...flex
  } = options
  const content = children.trim()
  const text = [prefix, content].filter(Boolean).join(' ')
  return Flexbox(h.div.class('lobe-snippet', 'el-snippet', className), {
    horizontal: true,
    align: 'center',
    gap: 8,
    height: 38,
    paddingBlock: 0,
    paddingInline: '12px 8px',
    ...flex,
  })
    .attrs({
      'data-code-type': 'highlighter',
      'data-variant': variant,
      'data-shadow': shadow ? '' : undefined,
    })
    .children(
      spotlight && h.div.class('lobe-snippet__spotlight').onMount(track()),
      h.div
        .class('lobe-snippet__highlight', 'lobe-snippet-highlight', 'lobe-syntax-highlighter')
        .attrs({ dir: 'ltr', 'data-language': language })
        .children(h.pre.children(h.code.children(...highlight(h, text, language)))),
      copyable &&
        h.div
          .class('lobe-snippet__copy')
          .children(CopyButton(h, { key, props: { content, size: 'small' }, onEmit: () => undefined })),
    )
}
