import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import Anchor, { type AnchorItem } from '@lobehub/ui/es/Anchor/index'

export function render(host: Element, items: AnchorItem[], useWindow: boolean, controlled: boolean) {
  function Sample() {
    const [active, setActive] = useState<string | null>(null)
    const [clicked, setClicked] = useState('无')
    return (
      <div>
        <Anchor
          aria-label="目录"
          items={items}
          offset={16}
          activeKey={controlled ? active : undefined}
          getContainer={() => (useWindow ? window : document.getElementById('reference'))}
          onChange={setActive}
          onClick={(event, item) => {
            setClicked(item.key)
            if (item.key === '草稿') event.preventDefault()
          }}
        />
        <output>
          当前：{active ?? '无'} · 点击：{clicked}
        </output>
      </div>
    )
  }
  createRoot(host).render(<Sample />)
}
