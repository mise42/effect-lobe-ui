import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import SideNav from '@lobehub/ui/es/SideNav/index'
import DraggableSideNav from '@lobehub/ui/es/DraggableSideNav/index'

export function render(node: Element, name: string) {
  const right = name === 'Right'
  const fixed = name === 'Fixed'
  function Demo() {
    const [expand, setExpand] = useState(!right)
    const [width, setWidth] = useState(240)
    const [status, setStatus] = useState('')
    if (name === 'SideNav')
      return (
        <div className="rail">
          <SideNav
            avatar={<b>A</b>}
            topActions={
              <>
                <a href="#Left">01</a>
                <a href="#Right">02</a>
              </>
            }
            bottomActions={<a href="#theme">↑</a>}
          />
        </div>
      )
    return (
      <div>
        <div className="frame">
          <DraggableSideNav
            placement={right ? 'right' : 'left'}
            expand={right ? expand : undefined}
            width={right ? width : undefined}
            minWidth={right ? 80 : undefined}
            maxWidth={320}
            showHandleWhenCollapsed
            showHandleHighlight
            expandable={!fixed}
            resizable={!fixed}
            showBorder={!fixed}
            header={(open) => <b>{open ? 'Library' : 'L'}</b>}
            body={(open) => (open ? '01    Recent\n02    Favorites\n03    Archive' : '01\n02\n03')}
            footer={(open) => (open ? '3 collections' : '3')}
            onExpandChange={setExpand}
            onWidthDragging={(delta, w) => setStatus(`Dragging: ${w} (${delta.width})`)}
            onWidthChange={(delta, w) => {
              if (w >= 80 + (width - 80) / 3) setWidth(w)
              setStatus(`Width: ${w} (${delta.width})`)
            }}
          />
        </div>
        <output>{status}</output>
      </div>
    )
  }
  createRoot(node).render(<Demo />)
}
