import { useState, type CSSProperties } from 'react'
import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import Combobox from '@lobehub/ui/es/Combobox/index'
import Button from '@lobehub/ui/es/Button/index'

const column: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 14, width: '100%', maxWidth: 320 }
const actions: CSSProperties = { display: 'flex', flexWrap: 'wrap', gap: 8 }

const cities = [
  { value: 'beijing', label: '北京', keywords: 'beijing bj 首都' },
  { value: 'shanghai', label: '上海', keywords: 'shanghai sh 魔都' },
  { value: 'shenzhen', label: '深圳', keywords: 'shenzhen sz 特区' },
  { value: 'hangzhou', label: '杭州', keywords: 'hangzhou hz 西湖' },
  { value: 'chengdu', label: '成都', keywords: 'chengdu cd 天府' },
  { value: 'lhasa', label: '拉萨（维护中）', keywords: 'lhasa ls', disabled: true },
]

const timezones = [
  { value: 'Asia/Shanghai', label: '北京 / 上海 (UTC+8)', keywords: 'china cst' },
  { value: 'Asia/Tokyo', label: '东京 (UTC+9)', keywords: 'japan jst' },
  { value: 'Europe/London', label: '伦敦 (UTC+0)', keywords: 'uk gmt' },
  { value: 'America/New_York', label: '纽约 (UTC-5)', keywords: 'us est' },
]

const environments = [
  { value: 'dev', label: '开发环境', keywords: 'development' },
  { value: 'stage', label: '预发环境', keywords: 'staging' },
  { value: 'prod', label: '生产环境', keywords: 'production' },
]

const samples = {
  Basic: () => {
    const [city, setCity] = useState<string | undefined>('shanghai')
    return (
      <div style={column}>
        <Combobox
          label="城市"
          options={cities}
          value={city}
          onChange={(value) => setCity(value)}
          texts={{
            placeholder: '搜索或选择城市',
            search: '输入城市、拼音或简称',
            empty: '未找到匹配城市',
          }}
        />
        <output>已选={city ?? '无'}</output>
      </div>
    )
  },
  States: () => {
    const [alpha, setAlpha] = useState<string | undefined>(undefined)
    const [tz, setTz] = useState<string | undefined>('Asia/Shanghai')
    return (
      <div style={column}>
        <Combobox label="Default" options={['Alpha', 'Beta', 'Gamma', 'Delta']} value={alpha} onChange={setAlpha} />
        <Combobox label="时区" options={timezones} value={tz} onChange={setTz} />
        <Combobox
          label="已禁用"
          options={[{ value: 'cn-east', label: '华东节点' }]}
          value="cn-east"
          disabled
        />
      </div>
    )
  },
  Controlled: () => {
    const [env, setEnv] = useState<string | undefined>('dev')
    const [refused, setRefused] = useState(0)
    const [open, setOpen] = useState(false)
    const [panelChoice, setPanelChoice] = useState<string | undefined>('dev')
    return (
      <div style={column}>
        <Combobox
          label="目标环境"
          options={environments}
          value={env}
          onChange={(value) => setEnv(value)}
          texts={{ placeholder: '选择环境', search: '搜索环境', empty: '无匹配环境' }}
        />
        <div style={actions}>
          <Button onClick={() => setEnv('prod')}>设为生产</Button>
          <Button onClick={() => setEnv(undefined)}>清空</Button>
          <Button onClick={() => setEnv('removed-env')}>失效值</Button>
          <Button onClick={() => setEnv('dev')}>重置</Button>
        </div>
        <Combobox
          label="锁定（父组件拒绝）"
          options={environments}
          value="dev"
          onChange={() => setRefused((n) => n + 1)}
          texts={{ search: '搜索环境', empty: '无匹配环境' }}
        />
        <Combobox
          label="受控展开"
          options={environments}
          value={panelChoice}
          open={open}
          onOpenChange={setOpen}
          onChange={(value) => setPanelChoice(value)}
          texts={{ search: '搜索环境', empty: '无匹配环境' }}
        />
        <div style={actions}>
          <Button onClick={() => setOpen((v) => !v)}>{open ? '关闭浮层' : '外部展开'}</Button>
        </div>
        <output>
          环境={env ?? '无'} · 拒绝={refused} · 展开={open ? '开' : '关'} · 受控项={panelChoice ?? '无'}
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
