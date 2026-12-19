import { Schema } from 'effect'
import { UiSchema, type View } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { Dialog, RadioGroup } from 'effect/ui/kit'
import { classes as css } from '../../lib/styles/image-collections'
import { Icon } from '../actions/index'

const text = Schema.optional(Schema.String)
const entry = Schema.Struct({
  id: Schema.String,
  src: Schema.String,
  alt: Schema.String,
  preview: Schema.optional(Schema.Boolean),
})
export const ImageGroup = Html.component({
  name: 'PreviewGroup',
  props: Schema.Struct({ preview: Schema.Boolean }),
  model: Schema.Null,
  message: Schema.Never,
  shares: {
    schema: Schema.Struct({ preview: Schema.Boolean, images: Schema.Array(entry) }),
    collects: { schema: entry },
    value: ({ props, collected }) => ({
      preview: props.preview,
      images: collected.filter((image) => image.preview ?? props.preview),
    }),
  },
}).make({ init: () => null, update: () => null, parts: () => ({}) })

/** Descendant ImagePreview components register with the closest enabled group. */
export function PreviewGroup<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly key?: string
    readonly children: View.Input<Msg>
    readonly enable?: boolean
    readonly preview?: boolean
  },
) {
  const content = h.div.style({ display: 'contents' }).children(options.children)
  return options.enable === false
    ? content
    : ImageGroup(h, {
        key: options.key,
        props: { preview: options.preview ?? true },
        view: () => content,
      })
}

const photo = Schema.Struct({ url: Schema.String, alt: text, caption: text, href: text })
export type ImageGalleryItem = Pick<typeof photo.Type, 'url' | 'alt' | 'caption'>
export type ImageGridItem = Omit<typeof photo.Type, 'alt'> & { readonly description?: string }

type CollectionOptions = {
  readonly key?: string
  readonly columns?: number
  readonly preview?: boolean
  readonly className?: string
}

export function ImageGrid<Msg>(
  h: Html.H<Msg>,
  options: CollectionOptions & {
    readonly images: readonly ImageGridItem[]
    readonly layout?: 'grid' | 'bento'
    readonly variant?: 'filled' | 'outlined' | 'borderless'
    readonly gap?: number | string
    readonly aspectRatio?: string
  },
) {
  const { key, columns = 3, gap = 2, layout, images, ...rest } = options
  const items = images
    .filter((item) => item?.url)
    .map(({ url, description, caption, href }) => ({
      url,
      caption,
      alt: description,
      href: href && /^(https?:|mailto:)/i.test(href.trim()) ? href.trim() : undefined,
    }))
  if (!items.length) return null
  return Collection(h, {
    key: key ?? 'grid',
    props: {
      ...rest,
      images: items,
      columns: Math.max(1, Math.floor(columns)),
      gap: typeof gap === 'number' ? `${gap * 4}px` : gap,
      feature: layout === 'bento' && items.length > 1,
    },
  })
}

export function ImageGallery<Msg>(
  h: Html.H<Msg>,
  options: CollectionOptions & {
    readonly images: readonly ImageGalleryItem[]
    readonly captionPlacement?: 'below' | 'overlay'
  },
) {
  const { key, captionPlacement = 'below', ...rest } = options
  const columns = Math.min(4, Math.max(2, Math.round(options.columns ?? 3)))
  const images = options.images
    .filter((item) => item?.url)
    .map(({ url, alt, caption }) => ({ url, alt, caption }))
  return Collection(h, {
    key: key ?? 'gallery',
    props: {
      ...rest,
      images,
      columns,
      captionPlacement,
      variant: 'borderless',
      feature: images.length > 3 && (images.length + 3) % columns === 0,
    },
  })
}

const Actions = UiSchema.TaggedEnum({
  Open: { id: Schema.String, index: Schema.Number },
  Close: {},
  Show: { index: Schema.Number },
  Start: { x: Schema.Number },
})
const Collection = Html.component({
  name: 'ImageCollection',
  props: Schema.Struct({
    images: Schema.Array(photo),
    columns: Schema.Number,
    feature: Schema.Boolean,
    preview: Schema.optional(Schema.Boolean),
    gap: text,
    aspectRatio: text,
    className: text,
    captionPlacement: Schema.optional(Schema.Literals(['below', 'overlay'])),
    variant: Schema.optional(Schema.Literals(['filled', 'outlined', 'borderless'])),
  }),
  model: Schema.Struct({
    id: Schema.NullOr(Schema.String),
    index: Schema.Number,
    x: Schema.NullOr(Schema.Number),
  }),
  message: Actions,
}).make({
  init: () => ({ id: null, index: 0, x: null }),
  onPropsChange: (next, prev) =>
    next.preview === false ||
    next.images.length !== prev.images.length ||
    next.images.some(({ url, href }, i) => url !== prev.images[i].url || href !== prev.images[i].href)
      ? Actions.Close()
      : undefined,
  update: {
    Open: ($, { id, index }) => $.evolve({ id, index }),
    Close: ($) => $.evolve({ id: null, x: null }),
    Start: ($, { x }) => $.evolve({ x }),
    Show: ($, { index }) => $.evolve({ index, x: null }),
  },
  view: (h, { id, index, x }) => {
    const {
      images,
      feature,
      columns,
      gap,
      preview,
      variant = 'filled',
      aspectRatio = '1 / 1',
      captionPlacement,
      className = '',
    } = h.props
    const gallery = !!captionPlacement
    const overlay = captionPlacement === 'overlay'
    const block = gallery ? 'lobe-image-gallery' : 'lobe-image-grid'
    const slides = images.flatMap((item, i) => (item.href ? [] : [i]))
    const trigger = (i: number) => h.id('photo', String(i))
    const current = images[slides[index]]
    const previous = Actions.Show({ index: Math.max(0, index - 1) })
    const next = Actions.Show({ index: Math.min(slides.length - 1, index + 1) })
    return Dialog(h, {
      props: { open: !!id && !!current, triggerId: id },
      onEmit: {
        RequestedOpen: ({ triggerId }) =>
          triggerId
            ? Actions.Open({ id: triggerId, index: slides.findIndex((i) => trigger(i) === triggerId) })
            : undefined,
        RequestedClose: () => Actions.Close(),
        Settled: () => undefined,
      },
      view: (dialog) =>
        h.div
          .class(`${block} ${gallery ? css.root : 'el-image-grid'} ${className}`)
          .attrs({
            'data-caption-placement': captionPlacement,
            'data-layout': gallery ? undefined : feature ? 'bento' : 'grid',
            'data-variant': gallery ? undefined : variant,
          })
          .style({ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gap })
          .children(
            images.map(({ url, alt, caption, href }, i) => {
              const lead = feature && i === 0
              const label = alt ?? caption ?? ''
              const image = h.img
                .class(`${block}__image el-photo ${css[variant]}`)
                .attrs({ src: url, alt: label, loading: 'lazy' })
              const content = href
                ? h.a
                    .attrs({
                      href,
                      target: '_blank',
                      rel: 'noopener noreferrer',
                      'aria-label': label || href,
                    })
                    .children(image)
                : preview === false
                  ? image
                  : dialog
                      .trigger(
                        h.button
                          .class('el-photo-open')
                          .attrs({ id: trigger(i), 'aria-label': `预览图片 ${label || i + 1}` }),
                      )
                      .children(image)
              const title =
                caption &&
                h.figcaption
                  .class(
                    `${block}__caption ${gallery ? (overlay ? css.overlay : css.caption) : 'el-grid-caption'}`,
                  )
                  .children(caption)
              return h.figure
                .class(gallery ? (lead ? css.feature : css.figure) : `${block}__item ${css.figure}`)
                .style(
                  lead && !gallery ? { gridColumn: `span ${Math.min(2, columns)}`, gridRow: 'span 2' } : {},
                )
                .children(
                  h.div
                    .class(gallery ? `${block}__item ${lead ? css.lead : css.item}` : 'el-grid-tile')
                    // A full-width lead has no neighboring square to size its two tracks.
                    .style(
                      lead && columns <= 2
                        ? { aspectRatio: '1 / 1', width: '100%' }
                        : gallery
                          ? {}
                          : lead
                            ? { flex: '1' }
                            : { aspectRatio },
                    )
                    .children(content, overlay && title),
                  !overlay && title,
                )
            }),
            current &&
              dialog.portal(h.div.class('lobe-preview-portal'))?.children(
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
                            `${current.alt ?? current.caption ?? ''} ${index + 1} / ${slides.length}`,
                          ),
                        dialog
                          .initialFocus(
                            dialog.close(h.button.class('lobe-modal-close').attr('aria-label', '关闭')),
                          )
                          .children('×'),
                      ),
                      h.div
                        .class('lobe-preview-frame el-photo-slide')
                        .on('pointerdown', (event) => Actions.Start({ x: event.x }), { capturePointer: true })
                        .on('pointerup', (event) =>
                          x === null || Math.abs(event.x - x) < 40
                            ? Actions.Show({ index })
                            : event.x < x
                              ? next
                              : previous,
                        )
                        .children(
                          h.img.attrs({
                            src: current.url,
                            alt: current.alt ?? current.caption ?? '',
                            draggable: 'false',
                          }),
                        ),
                      h.div.class('el-photo-nav').children(
                        slides.length > 1 &&
                          h.button
                            .attr('disabled', index === 0 ? '' : undefined)
                            .on('click', previous)
                            .children('上一张'),
                        h.a
                          .class('lobe-preview-download')
                          .attrs({ href: current.url, download: '' })
                          .children('下载图片'),
                        slides.length > 1 &&
                          h.button
                            .attr('disabled', index === slides.length - 1 ? '' : undefined)
                            .on('click', next)
                            .children('下一张'),
                      ),
                    ),
                ),
              ),
          ),
    })
  },
})

const option = Schema.Struct({
  label: Schema.String,
  value: Schema.String,
  img: Schema.String,
  alt: text,
  icon: Schema.optional(
    Schema.Array(
      Schema.Tuple([
        Schema.String,
        Schema.Record(Schema.String, Schema.Union([Schema.String, Schema.Number])),
      ]),
    ),
  ),
})
export type ImageSelectItem = typeof option.Type
const Pick = UiSchema.TaggedEnum({ Picked: { value: Schema.String } })
export const ImageSelect = Html.component({
  name: 'ImageSelect',
  props: Schema.Struct({
    options: Schema.optional(Schema.Array(option)),
    value: text,
    defaultValue: text,
    width: Schema.optional(Schema.Number),
    height: Schema.optional(Schema.Number),
    ariaLabel: text,
    className: text,
  }),
  model: Schema.Struct({ value: Schema.NullOr(Schema.String) }),
  message: Pick,
  events: Pick,
}).make({
  init: ({ props }) => ({ value: props.value ?? props.defaultValue ?? null }),
  update: { Picked: ($, { value }) => $.evolve({ value }).emit(Pick.Picked({ value })) },
  view: (h, model) => {
    const {
      options = [],
      value = model.value,
      width = 144,
      height = 86,
      ariaLabel = '选择图片',
      className = '',
    } = h.props
    return RadioGroup(h, {
      props: { value, items: options.map(({ value }) => ({ value })) },
      onEmit: { Picked: ({ value }) => Pick.Picked({ value }) },
      view: (group) =>
        group
          .root(h.div.class(`lobe-image-select el-image-select ${className}`))
          .attr('aria-label', ariaLabel)
          .children(
            options.map((item) => {
              const active = value === item.value
              return group
                .radio({
                  value: item.value,
                  element: h.button.class(`lobe-image-select__item ${active ? css.active : css.option}`),
                })
                .attrs({ 'data-active': active ? '' : undefined, 'aria-label': item.label })
                .children(
                  h.img
                    .class(`lobe-image-select__img ${active ? css.imgActive : css.img}`)
                    .attrs({
                      src: item.img,
                      alt: item.alt || item.value,
                      width: String(width),
                      height: String(height),
                    })
                    .style({ width: `${width}px`, height: `${height}px` }),
                  h.span
                    .class('lobe-image-select__label')
                    .children(item.icon && Icon(h, { icon: item.icon }), item.label),
                )
            }),
          ),
    })
  },
})
