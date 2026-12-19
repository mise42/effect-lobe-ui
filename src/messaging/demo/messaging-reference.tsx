import { useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import { Check, Pencil, Trash2 } from 'lucide-react'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
// @ts-expect-error Lobe 6.31 publishes this module without a declaration file.
import { FloatingLayerProvider } from '@lobehub/ui/es/hooks/useFloatingLayer'
import ActionIcon from '@lobehub/ui/es/ActionIcon/index'
import Button from '@lobehub/ui/es/Button/index'
import Tooltip from '@lobehub/ui/es/Tooltip/Tooltip'
import TooltipGroup from '@lobehub/ui/es/Tooltip/TooltipGroup'
import { toast, ToastHost } from '@lobehub/ui/es/Toast/index'

const samples = {
  Tooltip: () => (
    <div className="tooltip-demo">
      <TooltipGroup>
        <Tooltip title="编辑">
          <ActionIcon icon={Pencil} size="small" aria-label="编辑" />
        </Tooltip>
        <Tooltip title="保存">
          <ActionIcon icon={Check} size="small" aria-label="保存" />
        </Tooltip>
        <Tooltip title="删除" arrow placement="bottom">
          <ActionIcon icon={Trash2} size="small" aria-label="删除" />
        </Tooltip>
      </TooltipGroup>
      <Tooltip title="导出当前筛选的全部数据，最多 5000 行，完成后即可下载。" placement="right">
        <Button>导出</Button>
      </Tooltip>
    </div>
  ),
  Toast() {
    const [root, setRoot] = useState<HTMLDivElement | null>(null)
    const [mounted, setMounted] = useState(true)
    const repeats = useRef(0)
    const n = useRef(0)
    return (
      <div className="toast-stage">
        {/* Lobe portals one container per position; keep them out of the stage's flow. */}
        <div className="toast-layer" ref={setRoot} />
        {mounted && root && <ToastHost root={root} />}
        {mounted ? (
          <div className="toast-actions">
            <Button
              type="primary"
              onClick={() =>
                toast.success({
                  id: 'saved',
                  title: '已保存',
                  description: '更改已同步到所有设备。',
                })
              }
            >
              成功
            </Button>
            <Button
              onClick={() =>
                toast.error({
                  id: 'failed',
                  title: '提交失败',
                  description: '网络中断，请稍后重试。',
                })
              }
            >
              错误
            </Button>
            <Button onClick={() => toast.info({ id: 'plain', description: '已复制链接' })}>仅描述</Button>
            <Button
              onClick={() => {
                const sync = toast.loading({ id: 'sync', title: '同步中…' })
                setTimeout(() => sync.update({ type: 'success', title: '同步完成' }), 1500)
              }}
            >
              加载→完成
            </Button>
            <Button
              onClick={() =>
                toast.warning({
                  id: 'repeat',
                  title: '空间不足',
                  description: `第 ${++repeats.current} 次提醒`,
                  duration: 4000,
                })
              }
            >
              同 ID 刷新
            </Button>
            <Button
              onClick={() => {
                for (let i = 1; i <= 6; i++)
                  toast({
                    id: `burst-${n.current + i}`,
                    title: `通知 ${n.current + i}`,
                  })
                n.current += 6
              }}
            >
              连发 6 条
            </Button>
            <Button onClick={() => toast.dismiss('sync')}>关闭同步</Button>
          </div>
        ) : (
          <p className="toast-unmounted">通知容器已卸载</p>
        )}
        <div className="toast-controls">
          <Button onClick={() => setMounted(!mounted)}>{mounted ? '卸载容器' : '重新挂载'}</Button>
          <output className="toast-log" />
        </div>
      </div>
    )
  },
}

export function render(names: readonly (keyof typeof samples)[]) {
  for (const name of names) {
    const Sample = samples[name]
    createRoot(document.querySelector(`#${name} .reference`)!).render(
      <MotionProvider motion={motion}>
        {/* Lobe's Tooltip draws nothing without a layer; ThemeProvider supplies one in apps. */}
        <FloatingLayerProvider value={document.body}>
          <Sample />
        </FloatingLayerProvider>
      </MotionProvider>,
    )
  }
}
