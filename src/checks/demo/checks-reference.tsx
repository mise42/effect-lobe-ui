import { useState, type CSSProperties } from 'react'
import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import { Checkbox, CheckboxGroup } from '@lobehub/ui/es/Checkbox/index'
import { RadioGroup } from '@lobehub/ui/es/Radio/index'
import Switch from '@lobehub/ui/es/Switch/index'
import Button from '@lobehub/ui/es/Button/index'

// Same samples as ./checks.ts, rendered by Lobe UI 6.31 for the side-by-side comparison.
const row: CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16 }
const column: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 16, width: '100%' }

// Lobe's CheckboxGroup has no parent checkbox, so select-all is the antd pattern: a checkbox beside it.
function SelectAll(props: {
  label: string
  allLabel: string
  options: string[]
  value: string[]
  onChange: (value: string[]) => void
}) {
  const { options, value, onChange } = props
  const all = value.length === options.length
  return (
    <div role="group" aria-label={props.label} style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
      <Checkbox
        checked={all}
        indeterminate={value.length > 0 && !all}
        onChange={(checked) => onChange(checked ? options : [])}
      >
        {props.allLabel}
      </Checkbox>
      <CheckboxGroup options={options} value={value} onChange={(v) => onChange(v as string[])} />
    </div>
  )
}

const samples = {
  Checkbox: () => {
    const [grid, setGrid] = useState(false)
    const [notify, setNotify] = useState(true)
    const [partial, setPartial] = useState({ checked: false, mixed: true })
    const [circle, setCircle] = useState(true)
    return (
      <div style={row}>
        <Checkbox checked={grid} onChange={setGrid}>
          显示网格
        </Checkbox>
        <Checkbox checked={notify} onChange={setNotify}>
          接收提醒
        </Checkbox>
        <Checkbox
          checked={partial.checked}
          indeterminate={partial.mixed}
          onChange={(checked) => setPartial({ checked, mixed: false })}
        >
          部分完成
        </Checkbox>
        <Checkbox disabled>已归档</Checkbox>
        <Checkbox checked disabled>
          已锁定
        </Checkbox>
        <Checkbox shape="circle" checked={circle} onChange={setCircle}>
          圆形
        </Checkbox>
        <Checkbox aria-label="无文字" checked={grid} onChange={setGrid} />
      </div>
    )
  },
  CheckboxGroup: () => {
    const [layers, setLayers] = useState(['背景'])
    const [guides, setGuides] = useState(['水平'])
    return (
      <div style={column}>
        <SelectAll
          label="图层"
          allLabel="全部图层"
          options={['背景', '线稿', '阴影', '高光']}
          value={layers}
          onChange={setLayers}
        />
        <CheckboxGroup
          aria-label="辅助线"
          horizontal={false}
          options={['水平', '垂直', { label: '对角', value: '对角', disabled: true }]}
          value={guides}
          onChange={(v) => setGuides(v as string[])}
        />
      </div>
    )
  },
  RadioGroup: () => {
    const [sizing, setSizing] = useState('小号')
    const [format, setFormat] = useState('')
    return (
      <div style={column}>
        <RadioGroup
          label="画布尺寸"
          options={['小号', '中号', '大号', { label: '原始', value: '原始', disabled: true }]}
          value={sizing}
          onChange={setSizing}
        />
        <RadioGroup
          aria-label="导出格式"
          horizontal={false}
          options={[
            { label: 'JPG', value: 'jpg', description: '适合压缩照片' },
            { label: 'PNG', value: 'png', description: '支持透明背景' },
          ]}
          value={format}
          onChange={setFormat}
        />
      </div>
    )
  },
  Switch: () => {
    const [flags, setFlags] = useState({
      save: true,
      sync: false,
      compact: true,
      dense: false,
      updates: true,
    })
    const set = (key: keyof typeof flags) => (checked: boolean) => setFlags((f) => ({ ...f, [key]: checked }))
    return (
      <div style={column}>
        <div style={row}>
          <Switch aria-label="自动保存" checked={flags.save} onChange={set('save')} />
          <Switch aria-label="同步" checked={flags.sync} onChange={set('sync')} />
          <Switch aria-label="紧凑" size="small" checked={flags.compact} onChange={set('compact')} />
          <Switch aria-label="密集" size="small" checked={flags.dense} onChange={set('dense')} />
          <Switch aria-label="已停用" checked disabled />
          <Switch aria-label="保存中" checked={false} loading />
        </div>
        <div style={{ width: 360 }}>
          <Switch
            label="新版本提醒"
            description="有新版本可用时通知我"
            checked={flags.updates}
            onChange={set('updates')}
          />
        </div>
      </div>
    )
  },
  Controlled: () => {
    const initial = { boards: ['A 画板'], status: '草稿', starred: false, refused: 0 }
    const [state, setState] = useState(initial)
    const patch = (next: Partial<typeof initial>) => setState((s) => ({ ...s, ...next }))
    return (
      <div style={column}>
        <SelectAll
          label="画板"
          allLabel="全选"
          options={['A 画板', 'B 画板', 'C 画板']}
          value={state.boards}
          onChange={(boards) => patch({ boards })}
        />
        <RadioGroup
          aria-label="状态"
          options={['草稿', '成品']}
          value={state.status}
          onChange={(status) => patch({ status })}
        />
        <div style={row}>
          <Switch aria-label="仅看收藏" checked={state.starred} onChange={(starred) => patch({ starred })} />
          <Checkbox checked={false} onChange={() => setState((s) => ({ ...s, refused: s.refused + 1 }))}>
            锁定（父组件拒绝）
          </Checkbox>
          <Button onClick={() => setState(initial)}>重置</Button>
        </div>
        <output>
          画板={state.boards.join('、') || '无'} · 状态={state.status ?? '无'} · 仅看收藏=
          {state.starred ? '开' : '关'} · 拒绝={state.refused}
        </output>
      </div>
    )
  },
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
