import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import Button from '@lobehub/ui/es/Button/index'
import { Drawer } from '@lobehub/ui/es/Drawer/index'
import { ModalHost, confirmModal } from '@lobehub/ui/es/Modal/index'
import { instructions, shortcuts, simulate } from './overlays-data'

// Lobe UI 6.31 with the same content as ./overlays-native.ts. Lobe's confirm keeps Cancel
// usable while onOk runs and shows no error when it rejects.

const samples = {
  Drawer() {
    const [open, setOpen] = useState(false)
    const [nested, setNested] = useState(false)
    const [log, setLog] = useState('')
    const reset = () =>
      confirmModal({
        title: '确认重置？',
        content: '确认后将关闭抽屉。',
        okText: '重置',
        cancelText: '取消',
        okButtonProps: { danger: true },
        onOk: async () => {
          await simulate('reference:reset')
          setOpen(false)
          setLog('已确认：reset')
        },
      })
    return (
      <div className="overlays-demo">
        <Button onClick={() => setOpen(true)}>打开抽屉</Button>
        <Drawer
          open={open}
          title="抽屉示例"
          onClose={() => setOpen(false)}
          footer={
            <>
              <Button onClick={() => setOpen(false)}>关闭</Button>
              <Button danger onClick={reset}>
                重置示例
              </Button>
            </>
          }
        >
          <p className="overlays-instructions">{instructions}</p>
          <div>
            <Button onClick={() => setNested(true)}>快捷键</Button>
          </div>
          <Drawer open={nested} title="快捷键" width={320} onClose={() => setNested(false)}>
            <ul className="overlays-shortcuts">
              {shortcuts.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </Drawer>
        </Drawer>
        <output className="overlays-log">{log}</output>
      </div>
    )
  },
  Confirm() {
    const [log, setLog] = useState('')
    return (
      <div className="overlays-demo">
        <Button
          onClick={() =>
            confirmModal({
              title: '继续操作？',
              content: '首次操作会失败，请再次确认。',
              okText: '继续',
              cancelText: '取消',
              onOk: async () => {
                await simulate('reference:retry')
                setLog('已确认')
              },
              onCancel: () => setLog('已取消'),
            })
          }
        >
          打开确认框
        </Button>
        <output className="overlays-log">{log}</output>
      </div>
    )
  },
}

export function render(names: readonly (keyof typeof samples)[]) {
  for (const name of names) {
    const Sample = samples[name]
    createRoot(document.querySelector(`#${name} .reference`)!).render(
      <MotionProvider motion={motion}>
        <Sample />
        {name === 'Confirm' && <ModalHost />}
      </MotionProvider>,
    )
  }
}
