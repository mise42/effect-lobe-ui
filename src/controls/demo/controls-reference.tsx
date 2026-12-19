import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import { ChevronDown, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import Button from '@lobehub/ui/es/Button/index'
import Icon from '@lobehub/ui/es/Icon/index'
import { Input, InputPassword } from '@lobehub/ui/es/Input/index'
import Segmented from '@lobehub/ui/es/Segmented/index'
import type { RowName } from './controls-main'

const samples: Record<RowName, () => React.ReactNode> = {
  loading() {
    const [busy, setBusy] = useState(true)
    const [saved, setSaved] = useState(0)
    return (
      <form
        className="controls-row"
        onSubmit={(e) => {
          e.preventDefault()
          setSaved(saved + 1)
        }}
      >
        <Button onClick={() => setBusy(!busy)}>切换加载</Button>
        <Button variant="primary" htmlType="submit" loading={busy}>
          保存
        </Button>
        <Button danger icon={Trash2} loading={busy}>
          删除
        </Button>
        <output className="controls-out">已保存 {saved} 次</output>
      </form>
    )
  },
  icon: () => (
    <div className="controls-row">
      <Button type="primary" icon={Plus}>
        新建
      </Button>
      <Button icon={Pencil}>编辑</Button>
      <Button icon={Pencil} aria-label="修改" />
    </div>
  ),
  danger: () => (
    <div className="controls-row">
      <Button danger>清除</Button>
      <Button type="primary" danger>
        确认
      </Button>
      <Button type="text" danger>
        移除
      </Button>
      <Button danger disabled>
        禁用
      </Button>
    </div>
  ),
  collapse() {
    const [open, setOpen] = useState(false)
    return (
      <div className="controls-collapse">
        <Button
          type="text"
          block
          aria-expanded={open}
          icon={ChevronDown}
          iconPosition="end"
          onClick={() => setOpen(!open)}
        >
          更多选项
        </Button>
        {open && <div className="controls-panel">这里是展开的内容。</div>}
      </div>
    )
  },
  rich() {
    const [count, setCount] = useState(0)
    return (
      <div className="controls-row">
        <Button variant="link" onClick={() => setCount(count + 1)}>
          <strong>相册</strong>
          <span>12 张</span>
        </Button>
        <Button variant="link" danger href="#trash">
          <span>回收站</span>
        </Button>
        <output className="controls-out">{count}</output>
      </div>
    )
  },
  links() {
    const [count, setCount] = useState(0)
    return (
      <div className="controls-row">
        <Button size="small" href="data:text/plain,example" download="example.txt">
          下载
        </Button>
        <Button
          size="large"
          href="#preview"
          onClick={(e) => {
            e.preventDefault()
            setCount(count + 1)
          }}
        >
          预览
        </Button>
        <Button href="#wait" loading onClick={() => setCount(count + 1)}>
          等待
        </Button>
        <Button href="#disabled" disabled>
          禁用
        </Button>
        <output className="controls-out">{count}</output>
      </div>
    )
  },
  compact() {
    const [value, setValue] = useState('示例')
    const [composing, setComposing] = useState(false)
    const [count, setCount] = useState(0)
    return (
      <div className="controls-stack">
        <Input
          size="small"
          aria-label="关键词"
          allowClear
          value={value}
          suffix={<span>{composing ? '输入中' : `${value.length} 字`}</span>}
          onCompositionStart={() => setComposing(true)}
          onCompositionEnd={() => setComposing(false)}
          onChange={(e) => setValue(e.target.value)}
          onClear={() => setCount(count + 1)}
        />
        <output className="controls-out">已清空 {count} 次</output>
      </div>
    )
  },
  password: () => (
    <InputPassword
      aria-label="密码"
      placeholder="请输入密码"
      style={{ maxWidth: 320 }}
      visibilityToggleLabels={{ show: '显示密码', hide: '隐藏密码' }}
    />
  ),
  search() {
    const [value, setValue] = useState('')
    return (
      <Input
        size="large"
        prefix={<Icon icon={Search} />}
        aria-label="搜索"
        placeholder="输入关键词"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        style={{ maxWidth: 320 }}
      />
    )
  },
  submit() {
    const [qty, setQty] = useState('80')
    const [sent, setSent] = useState(0)
    return (
      <form
        className="controls-stack"
        onSubmit={(e) => {
          e.preventDefault()
          setSent(sent + 1)
        }}
      >
        <label htmlFor="ref-qty">数值（0–100）</label>
        <Input
          variant="outlined"
          id="ref-qty"
          type="number"
          min={0}
          max={100}
          step={1}
          inputMode="numeric"
          value={qty}
          onChange={(e) => setQty(e.target.value)}
        />
        <div className="controls-row">
          <Button htmlType="submit" variant="primary">
            提交
          </Button>
          <output className="controls-out">已提交 {sent} 次</output>
        </div>
      </form>
    )
  },
  segmented() {
    const [mode, setMode] = useState('preview')
    const [to, setTo] = useState('')
    return (
      <div className="controls-stack">
        <Segmented
          block
          value={mode}
          onChange={(v) => setMode(String(v))}
          options={[
            { label: '预览', value: 'preview' },
            { label: '编辑', value: 'edit' },
            { label: '禁用', value: 'disabled', disabled: true },
          ]}
        />
        {mode === 'edit' && (
          <Input
            variant="filled"
            id="ref-edit-to"
            aria-label="标题"
            placeholder="输入标题"
            maxLength={500}
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        )}
      </div>
    )
  },
}

export function render(names: readonly RowName[]) {
  for (const name of names) {
    const Sample = samples[name]
    createRoot(document.querySelector(`#${name} .reference`)!).render(
      <MotionProvider motion={motion}>
        <Sample />
      </MotionProvider>,
    )
  }
}
