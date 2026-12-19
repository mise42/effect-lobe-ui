import { Effect, Schema } from 'effect'
import { Mount, UiSchema } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { Dialog } from 'effect/ui/kit'
import { ImageGroup } from '../image-collections'
import { classes } from '../../lib/styles/image'

const size = Schema.optional(Schema.Union([Schema.Number, Schema.String]))
const css = (value?: number | string) => (typeof value === 'number' ? `${value}px` : value)
const slides = Schema.Array(Schema.Struct({ id: Schema.String, src: Schema.String, alt: Schema.String }))
const Status = Schema.Literals(['loading', 'loaded', 'error'])
type Status = typeof Status.Type
const Message = UiSchema.TaggedEnum({
  SetOpen: { open: Schema.Boolean },
  Register: { images: slides, index: Schema.Number },
  Show: { index: Schema.Number },
  Thumb: { status: Status },
  Large: { status: Status },
  ChangeSource: { thumb: Schema.Boolean, large: Schema.Boolean },
})

// Effect collects mounted readers in unspecified order. Snapshot them in DOM order on open.
const Register = Mount.make(
  'ImagePreview.Register',
  { args: { images: slides, opener: Schema.String } },
  (node: HTMLElement, { images, opener }) =>
    Effect.sync(() => {
      const root = node.getRootNode() as Document | ShadowRoot
      const entries = images.flatMap((image) => {
        const element = root.getElementById(image.id)
        return element ? [{ element, image }] : []
      })
      entries.sort((a, b) =>
        a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
      )
      return Message.Register({
        images: entries.map(({ image }) => image),
        index: entries.findIndex(({ image }) => image.id === opener),
      })
    }),
)

const frame = (
  h: Html.H<typeof Message.Type>,
  { src, alt, id }: { src: string; alt: string; id?: string },
  status: Status,
  objectFit?: 'contain' | 'cover',
) => {
  const expanded = id !== undefined
  const report = expanded ? Message.Large : Message.Thumb
  return h.span.class('lobe-preview-frame').children(
    status === 'error'
      ? h.span.attr('role', 'status').children('图片加载失败')
      : h.img
          .key(expanded ? id + src : src)
          .style({ objectFit })
          .attrs({ src, alt, loading: expanded ? 'eager' : 'lazy' })
          .on('load', report({ status: 'loaded' }))
          .on('error', report({ status: 'error' })),
    status === 'loading' &&
      h.span
        .class('lobe-preview-skeleton')
        .attrs({ role: 'status', 'aria-busy': 'true', 'aria-label': '正在加载图片' }),
  )
}

/** Thumbnail dimensions accept CSS lengths or pixels.
 * `previewSrc` corresponds to `preview.src` and defaults to the thumbnail source. */
export const ImagePreview = Html.component({
  name: 'ImagePreview',
  props: Schema.Struct({
    src: Schema.String,
    alt: Schema.String,
    previewSrc: Schema.optional(Schema.String),
    preview: Schema.optional(Schema.Boolean),
    width: size,
    height: size,
    size,
    minWidth: size,
    maxWidth: size,
    minHeight: size,
    maxHeight: size,
    objectFit: Schema.optional(Schema.Literals(['contain', 'cover'])),
    variant: Schema.optional(Schema.Literals(['filled', 'outlined', 'borderless'])),
  }),
  reads: {
    group: {
      provider: ImageGroup,
      optional: true,
      onChange: () => Message.SetOpen({ open: false }),
      report: (_, props, id) => ({
        id: id('thumb'),
        src: props.previewSrc ?? props.src,
        alt: props.alt,
        preview: props.preview,
      }),
    },
  },
  model: Schema.Struct({
    open: Schema.Boolean,
    thumb: Status,
    large: Status,
    images: slides,
    index: Schema.Number,
  }),
  message: Message,
}).make({
  init: () => ({ open: false, thumb: 'loading' as const, large: 'loading' as const, images: [], index: 0 }),
  onPropsChange: (next, prev) => {
    const thumb = next.src !== prev.src
    const large = (next.previewSrc ?? next.src) !== (prev.previewSrc ?? prev.src)
    return thumb || large || next.preview !== prev.preview
      ? Message.ChangeSource({ thumb, large })
      : undefined
  },
  update: {
    ChangeSource: ($, { thumb, large }) =>
      $.evolve({
        open: $.model.open && $.props.preview !== false,
        thumb: thumb ? 'loading' : $.model.thumb,
        large: large ? 'loading' : $.model.large,
      }),
    SetOpen: ($, { open }) => $.evolve({ open, large: 'loading', images: [], index: 0 }),
    Register: ($, { images, index }) => ($.model.open && index >= 0 ? $.evolve({ images, index }) : $.model),
    Show: ($, { index }) => $.evolve({ index, large: 'loading' }),
    Thumb: ($, { status }) => $.evolve({ thumb: status }),
    Large: ($, { status }) => ($.model.open ? $.evolve({ large: status }) : $.model),
  },
  view: (h, model) => {
    const {
      alt,
      src,
      previewSrc = src,
      size,
      width = size ?? 216,
      height = size ?? 144,
      minWidth,
      minHeight,
      maxWidth,
      maxHeight = '100%',
      variant = 'filled',
      objectFit = 'cover',
    } = h.props
    const group = h.reads.group
    const opener = h.id('thumb')
    const thumb = frame(h, { src, alt }, model.thumb, objectFit)
    const style = {
      width: css(width),
      height: css(height),
      minWidth: css(minWidth),
      minHeight: css(minHeight),
      maxWidth: css(maxWidth),
      maxHeight: css(maxHeight),
    }
    const className = `lobe-preview-trigger ${classes[variant]}`
    if (!(h.props.preview ?? group?.preview ?? true))
      return h.div.class(className).attr('data-variant', variant).style(style).children(thumb)
    const { index, images } = model
    const current = images[index] ?? { src: previewSrc, alt, id: opener }
    const previous = index > 0 ? Message.Show({ index: index - 1 }) : undefined
    const next = index + 1 < images.length ? Message.Show({ index: index + 1 }) : undefined
    return Dialog(h, {
      props: { open: model.open },
      onEmit: {
        RequestedOpen: () => Message.SetOpen({ open: true }),
        RequestedClose: () => Message.SetOpen({ open: false }),
        Settled: () => undefined,
      },
      view: (dialog) =>
        h.div.style({ display: 'contents' }).children(
          dialog
            .trigger(h.button.class(className).attrs({ id: opener, 'data-variant': variant }))
            .style(style)
            .attr('aria-label', `预览图片 ${alt}`)
            .children(thumb),
          dialog
            .portal(
              group && group.images.length > 1
                ? h.div.class('lobe-preview-portal').onMount(Register({ images: group.images, opener }))
                : h.div.class('lobe-preview-portal'),
            )
            ?.children(
              dialog.backdrop(h.div.class('lobe-preview-backdrop')),
              dialog.viewport(h.div.class('lobe-modal-viewport')).children(
                dialog
                  .popup(h.div.class('lobe-preview-popup'))
                  .on('keydown', ({ key }) =>
                    key === 'ArrowLeft' ? previous : key === 'ArrowRight' ? next : undefined,
                  )
                  .children(
                    h.header(
                      dialog
                        .title(h.h2.attr('aria-live', 'polite'))
                        .children(
                          current.alt || '图片预览',
                          images.length > 1 && ` ${index + 1} / ${images.length}`,
                        ),
                      dialog
                        .initialFocus(
                          dialog.close(h.button.class('lobe-modal-close').attr('aria-label', '关闭')),
                        )
                        .children('×'),
                    ),
                    frame(h, current, model.large),
                    h.div.class('el-photo-nav').children(
                      images.length > 1 &&
                        h.button
                          .disabled(!previous)
                          .on('click', () => previous)
                          .children('上一张'),
                      model.large === 'loaded' &&
                        h.a
                          .class('lobe-preview-download')
                          .attrs({ href: current.src, download: '' })
                          .children('下载图片'),
                      images.length > 1 &&
                        h.button
                          .disabled(!next)
                          .on('click', () => next)
                          .children('下一张'),
                    ),
                  ),
              ),
            ),
        ),
    })
  },
})
