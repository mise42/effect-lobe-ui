import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import Button from '@lobehub/ui/es/Button/index'
import Descriptions from '@lobehub/ui/es/Descriptions/index'
import Statistic from '@lobehub/ui/es/Statistic/index'
import Divider from '@lobehub/ui/es/Divider/index'

// Same samples as ./summary-samples.ts, rendered by Lobe UI 6.31. Lobe leaves empty values blank.
const items = [
  { label: '编号', children: 'ALB-00042' },
  { label: '名称', children: 'Mountain Collection' },
  { label: '总容量', children: '1,280,000', hint: 'KB · 原图' },
  { label: '张数', children: '12' },
  { label: '位置', children: null },
  { label: '备注', children: '', span: 2 },
  { label: '相册说明', children: '沿着山脊向西，记录从清晨到黄昏的光影', span: 2 },
]

const samples = {
  Descriptions: () => (
    <Descriptions title="相册信息" extra={<Button>编辑</Button>} column={2} items={items} />
  ),
  DescriptionsBordered: () => <Descriptions bordered column={2} items={items} />,
  Statistic: () => (
    <div className="demo-statistics">
      <Statistic title="总容量" value={1280000} precision={2} prefix="≈" />
      <Statistic title="同步进度" value={3} suffix="/ 11" />
      <Statistic title="容量变化" value="-1234.5" />
      <Statistic title="保留时间" value={undefined} suffix="天" />
      <Statistic title="评分" value={7.1234} precision={2} />
      <Statistic title="浏览量" loading />
    </div>
  ),
  Divider: () => (
    <div className="demo-dividers">
      <span>相册信息</span>
      <Divider />
      <span>图片预览设置</span>
      <Divider dashed />
      <Divider>导出设置</Divider>
      <Divider dashed>分享</Divider>
      <div className="demo-inline">
        ALB-00042
        <Divider orientation="vertical" />
        RAW
        <Divider orientation="vertical" dashed />
        2027-02-15
      </div>
    </div>
  ),
}

export function render(names: readonly (keyof typeof samples)[]) {
  for (const name of names) {
    const Sample = samples[name]
    createRoot(document.querySelector(`#${name} .reference`)!).render(
      <MotionProvider motion={motion}>
        <Sample />
      </MotionProvider>,
    )
  }
}
