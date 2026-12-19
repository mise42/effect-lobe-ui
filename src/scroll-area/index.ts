import type { Component, View } from 'effect/ui'
import type { Html } from 'effect/ui/html'
import { ScrollArea as KitScrollArea, type ScrollAreaProps, type ScrollAreaOrientation } from 'effect/ui/kit'
import { classes } from '../../lib/styles/scroll-area'

export type ScrollAreaParts = Component.Headless.Parts<typeof KitScrollArea>
export type ScrollAreaFadeOrientation = ScrollAreaOrientation | 'both'
type Fade = boolean | ScrollAreaFadeOrientation
type Child<Msg> = View.Content<Msg> | string | null | undefined | false
type Children<Msg> = Child<Msg> | ReadonlyArray<Child<Msg>>

interface Part {
  readonly className?: string
  readonly style?: Html.Style
  readonly attrs?: Record<string, string | undefined>
}
interface Root extends Part, ScrollAreaProps {
  readonly key?: string
}
interface Bar extends Part {
  readonly orientation?: ScrollAreaOrientation
  readonly keepMounted?: boolean
}
export interface ScrollAreaOptions<Msg> extends Root {
  readonly children?: Children<Msg>
  readonly scrollFade?: Fade
  readonly disableContentFit?: boolean
  readonly corner?: boolean
  readonly viewportProps?: Part
  readonly contentProps?: Part
  readonly scrollbarProps?: Bar
  readonly thumbProps?: Part
  readonly cornerProps?: Part
}

function element<Msg>(h: Html.H<Msg>, part: keyof typeof classes | 'content', options: Part) {
  return h.div
    .class(
      part === 'root' ? 'lobe-scroll-area' : `lobe-scroll-area__${part}`,
      part !== 'content' && classes[part],
      options.className,
    )
    .attrs(options.attrs ?? {})
    .style(options.style ?? {})
}

/** Compose both tracks inside one Kit scope so they share measurements and focus. */
export function ScrollAreaRoot<Msg>(
  h: Html.H<Msg>,
  options: Root & {
    readonly view: (area: ScrollAreaParts) => Children<Msg>
  },
) {
  return KitScrollArea(h, {
    key: options.key,
    props: { overflowEdgeThreshold: options.overflowEdgeThreshold },
    view: (area) => area.root(element(h, 'root', options)).children(options.view(area)),
  })
}

export function ScrollAreaViewport<Msg>(
  h: Html.H<Msg>,
  area: ScrollAreaParts,
  options: Part & { readonly scrollFade?: Fade } = {},
) {
  const fade = options.scrollFade
  return area.viewport(
    element(h, 'viewport', options).class(
      fade &&
        (fade === true || fade === 'vertical' ? 'lobe-scroll-area-fade' : `lobe-scroll-area-fade-${fade}`),
    ),
  )
}

export function ScrollAreaContent<Msg>(
  h: Html.H<Msg>,
  area: ScrollAreaParts,
  options: Part & { readonly disableContentFit?: boolean } = {},
) {
  const content = area.content(element(h, 'content', options))
  // Kit appends min-width:fit-content after consumer styles, including chained styles.
  const width = options.style?.minWidth || (options.disableContentFit && '0')
  return width ? content.style({ ...options.style, minWidth: `${width} !important` }) : content
}

export function ScrollAreaThumb<Msg>(h: Html.H<Msg>, options: Part = {}) {
  return element(h, 'thumb', options)
}

export function ScrollAreaScrollbar<Msg>(
  h: Html.H<Msg>,
  area: ScrollAreaParts,
  options: Bar & {
    readonly thumb?: ReturnType<typeof ScrollAreaThumb<Msg>>
  } = {},
) {
  return area.scrollbar({
    element: element(h, 'scrollbar', options),
    orientation: options.orientation,
    keepMounted: options.keepMounted,
    thumb: options.thumb ?? ScrollAreaThumb(h),
  })
}

export function ScrollAreaCorner<Msg>(h: Html.H<Msg>, area: ScrollAreaParts, options: Part = {}) {
  return area.corner(element(h, 'corner', options))
}

/** Like Lobe's shorthand, render one track (vertical by default). Both axes remain scrollable. */
export function ScrollArea<Msg>(h: Html.H<Msg>, options: ScrollAreaOptions<Msg>) {
  return ScrollAreaRoot(h, {
    ...options,
    view: (area) => [
      ScrollAreaViewport(h, area, { ...options.viewportProps, scrollFade: options.scrollFade }).children(
        ScrollAreaContent(h, area, {
          ...options.contentProps,
          disableContentFit: options.disableContentFit,
        }).children(options.children),
      ),
      ScrollAreaScrollbar(h, area, {
        ...options.scrollbarProps,
        thumb: ScrollAreaThumb(h, options.thumbProps),
      }),
      options.corner && ScrollAreaCorner(h, area, options.cornerProps),
    ],
  })
}
