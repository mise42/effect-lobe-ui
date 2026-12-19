import { createRoot } from 'react-dom/client'
import {
  ScrollArea,
  ScrollAreaRoot,
  ScrollAreaViewport,
  ScrollAreaContent,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaCorner,
} from '@lobehub/ui/es/ScrollArea/index'

function sample(count: number) {
  return (
    <div className="sample">
      {Array.from({ length: count }, (_, i) => (
        <div key={i}>Item {i + 1}</div>
      ))}
    </div>
  )
}

export function render() {
  createRoot(document.querySelector('#vertical .reference')!).render(
    <ScrollArea
      className="panel"
      scrollFade
      disableContentFit
      viewportProps={{ role: 'region', 'aria-label': 'List' }}
    >
      {sample(10)}
    </ScrollArea>,
  )
  createRoot(document.querySelector('#both .reference')!).render(
    <ScrollAreaRoot className="panel">
      <ScrollAreaViewport scrollFade="both" role="region" aria-label="Grid">
        <ScrollAreaContent>{sample(100)}</ScrollAreaContent>
      </ScrollAreaViewport>
      <ScrollAreaScrollbar>
        <ScrollAreaThumb />
      </ScrollAreaScrollbar>
      <ScrollAreaScrollbar orientation="horizontal">
        <ScrollAreaThumb />
      </ScrollAreaScrollbar>
      <ScrollAreaCorner />
    </ScrollAreaRoot>,
  )
}
