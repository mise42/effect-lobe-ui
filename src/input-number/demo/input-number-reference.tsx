import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import { Field } from '@base-ui/react/field'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import { InputNumber } from '@lobehub/ui/es/Input/index'
import type { RowName } from './input-number'

const fmt = (v: number | null) => (v === null ? 'null' : String(v))

const samples: Record<RowName, () => React.ReactNode> = {
  Basic() {
    const [qty, setQty] = useState<number | null>(null)
    const [price, setPrice] = useState<number | null>(120)
    const [committed, setCommitted] = useState<number | null>(120)
    const [enters, setEnters] = useState(0)
    return (
      <div className="demo-num-stack">
        <div className="demo-num-field">
          <label className="demo-num-label" htmlFor="ref-qty">
            数量（可空）
          </label>
          <InputNumber
            id="ref-qty"
            value={qty}
            placeholder="输入数量"
            locale="en-US"
            onChange={(value) => setQty(value)}
          />
        </div>
        <div className="demo-num-field">
          <label className="demo-num-label" htmlFor="ref-price">
            单价
          </label>
          <InputNumber
            id="ref-price"
            value={price}
            prefix="¥"
            suffix="元"
            locale="en-US"
            onChange={(value) => setPrice(value)}
            onValueCommitted={(value) => setCommitted(value)}
            onPressEnter={() => setEnters((n) => n + 1)}
          />
        </div>
        <output className="demo-num-out">
          {`数量: ${fmt(qty)} · 单价: ${fmt(price)} · 提交: ${fmt(committed)} · 回车: ${enters}`}
        </output>
      </div>
    )
  },
  Step() {
    const [decimal, setDecimal] = useState<number | null>(0.1)
    const [snapped, setSnapped] = useState<number | null>(0.5)
    return (
      <div className="demo-num-stack">
        <div className="demo-num-field">
          <label className="demo-num-label" htmlFor="ref-decimal">
            小数步长
          </label>
          <InputNumber
            id="ref-decimal"
            value={decimal}
            min={0}
            max={10}
            step={0.1}
            smallStep={0.05}
            largeStep={1}
            precision={2}
            locale="en-US"
            onChange={(value) => setDecimal(value)}
          />
        </div>
        <div className="demo-num-field">
          <label className="demo-num-label" htmlFor="ref-snapped">
            对齐步长
          </label>
          <InputNumber
            id="ref-snapped"
            value={snapped}
            min={0}
            max={5}
            step={0.25}
            snapOnStep
            locale="en-US"
            onChange={(value) => setSnapped(value)}
          />
        </div>
        <output className="demo-num-out">
          {`小数: ${fmt(decimal)} · 对齐: ${fmt(snapped)}`}
        </output>
      </div>
    )
  },
  Bounds() {
    const [bounded, setBounded] = useState<number | null>(10)
    const [overflow, setOverflow] = useState<number | null>(50)
    const outOfRange = overflow !== null && (overflow < 0 || overflow > 100)
    return (
      <div className="demo-num-stack">
        <div className="demo-num-field">
          <label className="demo-num-label" htmlFor="ref-bounded">
            范围限值
          </label>
          <InputNumber
            id="ref-bounded"
            value={bounded}
            min={-5}
            max={10}
            step={1}
            largeStep={5}
            changeOnWheel
            locale="en-US"
            onChange={(value) => setBounded(value)}
          />
        </div>
        <Field.Root className="demo-num-field" invalid={outOfRange}>
          <label className="demo-num-label" htmlFor="ref-overflow">
            越界校验
          </label>
          <InputNumber
            id="ref-overflow"
            value={overflow}
            min={0}
            max={100}
            allowOutOfRange
            locale="en-US"
            onChange={(value) => setOverflow(value)}
          />
        </Field.Root>
        <output className="demo-num-out">
          {`限值: ${fmt(bounded)} · 越界: ${fmt(overflow)}`}
        </output>
      </div>
    )
  },
  Variants() {
    const [small, setSmall] = useState<number | null>(8)
    const [middle, setMiddle] = useState<number | null>(16)
    const [large, setLarge] = useState<number | null>(24)
    const [filled, setFilled] = useState<number | null>(42)
    const [borderless, setBorderless] = useState<number | null>(7)
    const [shadow, setShadow] = useState<number | null>(12)
    const [plain, setPlain] = useState<number | null>(100)
    const [invalid, setInvalid] = useState<number | null>(0)
    return (
      <div className="demo-num-grid">
        <InputNumber aria-label="小号" size="small" value={small} locale="en-US" onChange={setSmall} />
        <InputNumber aria-label="中号" size="middle" value={middle} locale="en-US" onChange={setMiddle} />
        <InputNumber aria-label="大号" size="large" value={large} locale="en-US" onChange={setLarge} />
        <InputNumber aria-label="填充变体" variant="filled" value={filled} locale="en-US" onChange={setFilled} />
        <InputNumber
          aria-label="无边框变体"
          variant="borderless"
          value={borderless}
          locale="en-US"
          onChange={setBorderless}
        />
        <InputNumber aria-label="阴影变体" shadow value={shadow} locale="en-US" onChange={setShadow} />
        <InputNumber aria-label="无步进按钮" controls={false} value={plain} locale="en-US" onChange={setPlain} />
        <Field.Root invalid style={{ display: 'contents' }}>
          <InputNumber
            aria-label="错误态"
            value={invalid}
            locale="en-US"
            onChange={setInvalid}
          />
        </Field.Root>
        <InputNumber aria-label="只读示例" readOnly value={30} locale="en-US" />
        <InputNumber aria-label="禁用示例" disabled value={15} locale="en-US" />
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
