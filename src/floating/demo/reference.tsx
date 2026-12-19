import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import Button from '@lobehub/ui/es/Button/index'
import { FloatingPanel } from '@lobehub/ui/es/FloatingPanel/index'
import { FloatingSheet } from '@lobehub/ui/es/FloatingSheet/index'
import { panel, sheet } from './options'

function Sample() {
  const [open, setOpen] = useState(false)
  const [visible, setVisible] = useState(false)
  const [closed, count] = useState(0)
  return (
    <div>
      <div className="floating-tools">
        <Button onClick={() => setOpen(true)}>打开浮窗</Button>
        <FloatingPanel
          {...panel}
          open={open}
          onClose={() => setOpen(false)}
          afterClose={() => count((n) => n + 1)}
        >
          <div className="floating-copy">拖动边缘或角落可调整大小。</div>
        </FloatingPanel>
        <Button onClick={() => setVisible(true)}>打开底部面板</Button>
      </div>
      <div className="floating-stage">
        <FloatingSheet
          {...sheet}
          open={visible}
          onOpenChange={setVisible}
          headerActions={<Button onClick={() => setVisible(false)}>关闭</Button>}
        >
          <div className="floating-copy">向上拖动展开，向下拖动收起。</div>
        </FloatingSheet>
      </div>
      <output>浮窗已关闭 {closed} 次</output>
    </div>
  )
}
createRoot(document.querySelector('.reference')!).render(
  <MotionProvider motion={motion}>
    <Sample />
  </MotionProvider>,
)
