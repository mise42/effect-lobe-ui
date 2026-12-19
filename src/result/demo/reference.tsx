import { createRoot } from 'react-dom/client'
import type { ComponentProps } from 'react'
import Result from '@lobehub/ui/es/Result/index'

export function render(cell: Element, sample: ComponentProps<typeof Result>, custom: boolean) {
  createRoot(cell).render(
    <Result
      {...sample}
      icon={custom && <span style={{ fontSize: 32 }}>★</span>}
      extra={custom && <a href="#info">返回顶部</a>}
    >
      {custom && <small>共 3 项</small>}
    </Result>,
  )
}
