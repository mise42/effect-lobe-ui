import { Effect, Fiber, Layer, Schema } from 'effect'
import { BrowserHost, Html } from 'effect/ui/html'
import {
  ScrollArea,
  ScrollAreaRoot,
  ScrollAreaViewport,
  ScrollAreaContent,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaCorner,
} from 'effect-lobe-ui'

const panel = (both: boolean) =>
  Html.component({
    name: both ? 'GridDemo' : 'ListDemo',
    model: Schema.Struct({}),
    message: Schema.Never,
  }).make({
    init: () => ({}),
    update: () => ({}),
    view: (h) => {
      const children = h.div
        .class('sample')
        .children(Array.from({ length: both ? 100 : 10 }, (_, i) => h.div.children(`Item ${i + 1}`)))
      if (!both)
        return ScrollArea(h, {
          className: 'panel',
          scrollFade: true,
          disableContentFit: true,
          viewportProps: { attrs: { role: 'region', 'aria-label': 'List' } },
          children,
        })
      return ScrollAreaRoot(h, {
        className: 'panel',
        view: (area) => [
          ScrollAreaViewport(h, area, {
            scrollFade: 'both',
            attrs: { role: 'region', 'aria-label': 'Grid' },
          }).children(ScrollAreaContent(h, area).children(children)),
          ScrollAreaScrollbar(h, area),
          ScrollAreaScrollbar(h, area, { orientation: 'horizontal', thumb: ScrollAreaThumb(h) }),
          ScrollAreaCorner(h, area),
        ],
      })
    },
  })

export function mount() {
  const fiber = Effect.runFork(
    Layer.launch(
      Layer.mergeAll(
        BrowserHost.mount(panel(false), {}, document.querySelector('#vertical .effect')!),
        BrowserHost.mount(panel(true), {}, document.querySelector('#both .effect')!),
      ),
    ),
  )
  if (import.meta.hot) {
    import.meta.hot.accept((next) => next?.mount())
    import.meta.hot.dispose(() => Effect.runPromise(Fiber.interrupt(fiber)))
  }
}
