import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import { Inbox } from 'lucide-react'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import Spin from '@lobehub/ui/es/Spin/index'
import LoadingDots from '@lobehub/ui/es/chat/LoadingDots/LoadingDots'
import Skeleton from '@lobehub/ui/es/Skeleton/index'
import Progress from '@lobehub/ui/es/Progress/index'
import Empty from '@lobehub/ui/es/Empty/index'
import Button from '@lobehub/ui/es/Button/index'

// Same samples as ./loading-native.ts, rendered by Lobe UI 6.31 for the side-by-side check.
const column = {
  display: 'flex',
  flexDirection: 'column',
  gap: 16,
  width: '100%',
} as const

const samples = {
  Spin: () => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
      <Spin size="small" />
      <Spin />
      <Spin size="large" />
      <Spin percent={60} size="large" />
      <Spin size="large" variant="network" />
    </div>
  ),
  LoadingDots: () => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
      <LoadingDots />
      <LoadingDots variant="typing" size={6} gap={0} color="#528bff" />
      <LoadingDots variant="wave" />
      <LoadingDots variant="pulse" />
      <LoadingDots variant="orbit" />
    </div>
  ),
  SpinOverlay: () => (
    <Spin tip="正在保存…">
      <div
        style={{
          padding: 16,
          border: '1px solid var(--lobe-color-border)',
          borderRadius: 8,
          width: '100%',
        }}
      >
        <div>旅行相册</div>
        <div style={{ color: 'var(--lobe-color-text-secondary)' }}>夏日海岸 · 24 张照片</div>
      </div>
    </Spin>
  ),
  Skeleton: () => (
    <div style={column}>
      <Skeleton type="text" />
      <Skeleton type="card" />
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <Skeleton width={32} height={32} radius="50%" />
        <Skeleton style={{ flex: 1 }} height={16} animated="sweep" />
      </div>
    </div>
  ),
  SkeletonChart: () => <Skeleton type="chart" />,
  Progress: () => (
    <div style={column}>
      <Progress percent={40} label="上传照片" size={6} />
      <Progress percent={65} label="同步照片" status="active" />
      <Progress percent={27} label="相册" size={9} format={(p) => `${Math.round((p * 11) / 100)}/11 项`} />
      <Progress percent={100} label="导出完成" status="success" size="large" />
      <Progress
        percent={30}
        label="上传失败"
        status="exception"
        caption="网络连接中断，请重试。"
        size="small"
      />
    </div>
  ),
  ProgressCircle: () => (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 24,
        flexWrap: 'wrap',
      }}
    >
      <Progress type="circle" percent={75} size="small" />
      <Progress type="circle" percent={75} />
      <Progress type="circle" percent={45} size={56} />
      <Progress
        type="circle"
        percent={100}
        status="success"
        size="large"
        label="处理"
        caption="11 项全部通过"
      />
    </div>
  ),
  Empty: () => (
    <div style={column}>
      <Empty icon={Inbox} title="还没有相册" description="创建相册，整理你的照片。" />
      <Empty variant="dashed" title="添加相册" description="从模板选择或手动填写" onClick={() => {}} />
      <Empty
        type="page"
        icon={Inbox}
        title="暂无收藏"
        description="收藏的照片会出现在这里。"
        action={<Button variant="primary">查看全部照片</Button>}
      />
    </div>
  ),
  Live: () => (
    <span style={{ color: 'var(--lobe-color-text-tertiary)' }}>Lobe 6.31 没有不确定进度，仅原生演示。</span>
  ),
}

export function render() {
  for (const [name, Sample] of Object.entries(samples)) {
    createRoot(document.querySelector(`#${name} .reference`)!).render(
      <MotionProvider motion={motion}>
        <Sample />
      </MotionProvider>,
    )
  }
}
