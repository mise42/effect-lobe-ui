import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import { Plus } from 'lucide-react'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import Tag from '@lobehub/ui/es/Tag/index'
import Alert from '@lobehub/ui/es/Alert/index'
import Button from '@lobehub/ui/es/Button/index'

// Same samples as ./feedback-alerts.ts, rendered by Lobe UI 6.31 for the pixel comparison.
const samples = {
  Tag: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
      <Tag>默认</Tag>
      <Tag size="small" color="warning">
        未保存
      </Tag>
      <Tag size="small" color="error" title="文件过大">
        上传失败
      </Tag>
      <Tag color="success">已完成</Tag>
      <Tag size="small" color="processing">
        正在同步 · 2 项
      </Tag>
      <Tag variant="outlined">已收藏</Tag>
      <Tag>
        编号 <span style={{ fontFamily: 'monospace', fontWeight: 'bold' }}>A-12</span>
      </Tag>
    </div>
  ),
  Alert: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, width: '100%' }}>
      <Alert
        type="error"
        showIcon
        style={{ width: '100%' }}
        title="图片加载失败"
        description="请检查网络后重试。"
      />
      <Alert type="warning" showIcon title="尚有更改未保存" />
      <Alert
        type="info"
        showIcon
        title="页面已更新，刷新后显示最新内容"
        action={<Button size="small">刷新页面</Button>}
      />
      <Alert banner title="可以添加新项目" icon={Plus} closable />
      <Alert
        type="success"
        title="同步已完成"
        showIcon={false}
        closable={{ disabled: true, 'aria-label': '关闭提示', closeIcon: <span>×</span> }}
      />
    </div>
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
