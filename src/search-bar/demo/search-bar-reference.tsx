import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import Button from '@lobehub/ui/es/Button/index'
import SearchBar from '@lobehub/ui/es/SearchBar/index'
import type { RowName } from './search-bar'

const samples: Record<RowName, () => React.ReactNode> = {
  Basic() {
    const [input, setInput] = useState('')
    const [searched, setSearched] = useState('')
    const [searchCount, setSearchCount] = useState(0)
    const [clearCount, setClearCount] = useState(0)
    return (
      <div className="demo-search-stack">
        <SearchBar
          enableShortKey
          shortKey="mod+k"
          placeholder="搜索组件或文档..."
          onInputChange={(value) => setInput(value)}
          onSearch={(value) => {
            setSearched(value)
            setSearchCount((n) => n + 1)
          }}
          onClear={() => setClearCount((n) => n + 1)}
        />
        <output className="demo-search-out">
          输入：{input || '（空）'} · 搜索：{searched || '（空）'}（{searchCount} 次） · 清空：
          {clearCount} 次
        </output>
      </div>
    )
  },
  Variants() {
    return (
      <div className="demo-search-stack">
        <SearchBar size="small" variant="filled" placeholder="小号填充搜索" />
        <SearchBar
          size="middle"
          variant="outlined"
          defaultValue="已有关键词"
          placeholder="默认描边搜索"
        />
        <SearchBar size="large" variant="borderless" placeholder="大号无边框搜索" />
      </div>
    )
  },
  Loading() {
    const [value, setValue] = useState('')
    const [loading, setLoading] = useState(false)
    const [searched, setSearched] = useState('')
    const [searchCount, setSearchCount] = useState(0)
    const [clearCount, setClearCount] = useState(0)
    return (
      <div className="demo-search-stack">
        <SearchBar
          value={value}
          loading={loading}
          placeholder="受控搜索框"
          onInputChange={(next) => setValue(next)}
          onSearch={(next) => {
            setSearched(next)
            setSearchCount((n) => n + 1)
          }}
          onClear={() => setClearCount((n) => n + 1)}
        />
        <div className="demo-search-actions">
          <Button onClick={() => setLoading((on) => !on)}>{loading ? '停止加载' : '切换加载'}</Button>
          <Button onClick={() => setValue('样式令牌')}>填入示例</Button>
          <Button onClick={() => setValue('')}>外部清空</Button>
        </div>
        <output className="demo-search-out">
          状态：{loading ? '加载中' : '空闲'} · 当前值：{value || '（空）'} · 搜索：
          {searched || '（空）'}（{searchCount} 次） · 清空：{clearCount} 次
        </output>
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
