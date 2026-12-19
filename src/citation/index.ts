// Lobe UI 6.31 Citation (MIT, see LICENSE.lobe-ui).
import { Effect, Schema } from 'effect'
import { Mount, UiSchema, View } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { Icon } from '../actions/index'
import { classes as c } from '../../lib/styles/citation'

export interface CitationTexts {
  readonly source?: string
  readonly openSource?: string
}

type Part = 'root' | 'marker' | 'card'
export interface CitationProps<Msg> {
  readonly key?: string
  readonly index?: number
  readonly label?: View.Input<Msg> | number
  readonly source?: View.Input<Msg>
  readonly title?: View.Input<Msg>
  readonly snippet?: View.Input<Msg>
  readonly url?: string
  readonly texts?: CitationTexts
  readonly className?: string
  readonly style?: Html.Style
  readonly classNames?: Partial<Record<Part, string>>
  readonly styles?: Partial<Record<Part, Html.Style>>
}

const message = UiSchema.TaggedEnum({ Open: {}, Close: {}, Toggle: {}, Failed: { host: Schema.String } })
const dismiss = Mount.make('Citation.Dismiss', {}, (card: HTMLElement) =>
  Effect.callback<typeof message.Type>((resume) => {
    const root = card.parentElement!
    const controller = new AbortController()
    const { signal } = controller
    const close = () => resume(Effect.succeed(message.Close()))
    card.ownerDocument.addEventListener(
      'mousedown',
      (event) => {
        if (!root.contains(event.target as Node)) close()
      },
      { signal },
    )
    card.ownerDocument.addEventListener(
      'keydown',
      (event) => {
        if (event.key !== 'Escape') return
        if (card.contains(card.ownerDocument.activeElement)) root.querySelector('button')?.focus()
        close()
      },
      { signal },
    )
    return Effect.sync(() => controller.abort())
  }),
)

const isolate = Mount.make('Citation.Click', {}, (button: HTMLElement) =>
  Effect.callback<never>(() => {
    const stop = (event: Event) => event.stopPropagation()
    button.addEventListener('click', stop)
    return Effect.sync(() => button.removeEventListener('click', stop))
  }),
)
const style = Schema.optional(
  Schema.declare((value): value is Html.Style => typeof value === 'object' && value !== null),
)
const text = Schema.optional(Schema.String)
const Card = Html.component({
  name: 'Citation',
  props: Schema.Struct({
    host: text,
    sourceLabel: Schema.String,
    className: text,
    classNames: Schema.optional(Schema.Struct({ root: text, marker: text, card: text })),
    style,
    styles: Schema.optional(Schema.Struct({ root: style, marker: style, card: style })),
    hasSource: Schema.Boolean,
  }),
  slots: ['marker', 'source', 'details'],
  model: Schema.Struct({ open: Schema.Boolean, failed: text }),
  message,
}).make({
  init: () => ({ open: false }),
  update: {
    Open: ($) => $.evolve({ open: true }),
    Close: ($) => $.evolve({ open: false, failed: undefined }),
    Toggle: ($) => $.evolve({ open: !$.model.open, failed: undefined }),
    Failed: ($, { host }) => $.evolve({ failed: host }),
  },
  view: (h, { open, failed }) => {
    const { host, sourceLabel, className, classNames, style, styles, hasSource } = h.props
    return h.span
      .class('lobe-citation effect-citation', c.root, className, classNames?.root)
      .style({ ...style, ...styles?.root })
      .attrs({ 'data-open': open ? '' : undefined })
      .on('pointerenter', ({ pointerType }) => (pointerType === 'touch' ? undefined : message.Open()))
      .on('pointerleave', ({ pointerType }) => (pointerType === 'touch' ? undefined : message.Close()))
      .children(
        h.button
          .class('lobe-citation__marker', c.marker, classNames?.marker)
          .style(styles?.marker ?? {})
          .attrs({ type: 'button', 'aria-label': sourceLabel, 'aria-expanded': open ? 'true' : 'false' })
          .onMount(isolate())
          .on('click', message.Toggle())
          .children(h.slots.marker),
        open &&
          h.span
            .class('lobe-citation__card', c.card, classNames?.card)
            .style(styles?.card ?? {})
            .attr('role', 'dialog')
            .onMount(dismiss())
            .children(
              hasSource &&
                h.span.class('lobe-citation__source', c.source).children(
                  host &&
                    h.span
                      .class('lobe-favicon', c.favicon)
                      .style({ width: '16px', height: '16px' })
                      .attrs({ 'data-shape': 'square', 'data-fallback': failed === host ? '' : undefined })
                      .children(
                        failed === host
                          ? Icon(h, {
                              size: 16,
                              icon: [
                                ['circle', { cx: 12, cy: 12, r: 10 }],
                                ['path', { d: 'M2 12h20M12 2a15 15 0 0 0 0 20 15 15 0 0 0 0-20' }],
                              ],
                            })
                          : h.img
                              .class('lobe-favicon__image', c.image)
                              .attrs({
                                src: `https://icons.duckduckgo.com/ip3/${host}.ico`,
                                alt: '',
                                width: '16',
                                height: '16',
                                loading: 'lazy',
                                draggable: 'false',
                              })
                              .on('error', message.Failed({ host })),
                      ),
                  h.slots.source,
                ),
              h.slots.details,
            ),
      )
  },
})

export function Citation<Msg>(h: Html.H<Msg>, options: CitationProps<Msg> = {}) {
  const { key, index = 1, label, title, snippet, url, texts, className, classNames, style, styles } = options
  const parsed = url && URL.canParse(url) ? new URL(url) : undefined
  const href =
    parsed && (parsed.protocol === 'http:' || parsed.protocol === 'https:') ? parsed.href : undefined
  const host = href ? parsed?.hostname.replace(/^www\./, '') : undefined
  const source = options.source ?? host
  const marker = label ?? index
  const markerText = typeof marker === 'string' || typeof marker === 'number' ? marker : index
  const sourceLabel = (texts?.source ?? 'Source {marker}').replace('{marker}', String(markerText))
  const slot = (content: View.Input<Msg>) =>
    View.toNode<Msg, never>(h.span.style({ display: 'contents' }).children(content))
  const slots = {
    marker: slot(typeof marker === 'number' ? String(marker) : marker),
    source: slot(source),
    details: slot([
      title != null && h.span.class('lobe-citation__title', c.title).children(title),
      snippet != null && h.span.class('lobe-citation__snippet', c.snippet).children(snippet),
      href &&
        h.a
          .class('lobe-citation__link', c.link)
          .attrs({ href, target: '_blank', rel: 'noopener noreferrer' })
          .children(texts?.openSource ?? 'Open source'),
    ]),
  }
  return Card<Msg, never, typeof slots>(h, {
    key,
    slots,
    props: {
      host,
      sourceLabel,
      className,
      classNames,
      style,
      styles,
      hasSource: source != null && source !== '',
    },
  })
}
