import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import {
  DraggablePanel,
  DraggablePanelBody,
  DraggablePanelRoot,
  DraggablePanelContent,
  DraggablePanelToggle,
  DraggablePanelHandle,
  DraggablePanelContainer,
  DraggablePanelHeader,
  DraggablePanelFooter,
} from '@lobehub/ui/es/DraggablePanel/index'
import type { Sample } from './main'

export function render(node: Element, name: string, sample: Sample) {
  const axis = name === 'Bottom' ? 'height' : 'width'
  function Demo() {
    const [expand, setExpand] = useState(true)
    const [size, setSize] = useState<number>(sample.defaultSize[axis])
    const [preview, setPreview] = useState(size)
    const [delta, setDelta] = useState(0)
    const [count, setCount] = useState(0)
    function commit(next: number, delta: number) {
      setSize(next)
      setPreview(next)
      setDelta(delta)
      setCount((n) => n + 1)
    }
    return (
      <div>
        <div className="stage">
          {name === 'Parts' ? (
            <DraggablePanelRoot
              placement="left"
              defaultSize={180}
              min={120}
              max={260}
              backgroundColor={sample.backgroundColor}
              onSizeChange={commit}
              onSizeDragging={setPreview}
            >
              <DraggablePanelToggle showHandleWhenCollapsed />
              <DraggablePanelContent>
                <DraggablePanelContainer style={{ height: '100%' }}>
                  <DraggablePanelHeader title="Panel" />
                  <DraggablePanelBody>Content</DraggablePanelBody>
                  <DraggablePanelFooter>Footer</DraggablePanelFooter>
                </DraggablePanelContainer>
              </DraggablePanelContent>
              <DraggablePanelHandle />
            </DraggablePanelRoot>
          ) : (
            <DraggablePanel
              {...sample}
              expand={name === 'Right' ? expand : undefined}
              onExpandChange={setExpand}
              size={name === 'Right' ? { width: size } : undefined}
              onSizeChange={(d, s) => commit(Number(s[axis]), Number(d[axis]))}
              onSizeDragging={(_, s) => setPreview(Number(s[axis]))}
            >
              <DraggablePanelBody>{name === 'Bottom' ? '60–150 px' : '120–260 px'}</DraggablePanelBody>
            </DraggablePanel>
          )}
        </div>
        <output>{`${size} px · Δ ${delta} · commits ${count} · last ${preview}`}</output>
      </div>
    )
  }
  createRoot(node).render(
    <MotionProvider motion={motion}>
      <Demo />
    </MotionProvider>,
  )
}
