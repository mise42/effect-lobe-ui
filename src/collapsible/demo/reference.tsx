import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import Collapsible from '@lobehub/ui/es/Collapsible/index'

function Demo({ keepMounted }: { keepMounted: boolean }) {
  const [open, setOpen] = useState(true)
  return (
    <div>
      <button aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? '收起' : '展开'}
      </button>
      <Collapsible open={open} keepMounted={keepMounted} contentStyle={{ paddingTop: 12 }}>
        <label>
          名称 <input placeholder="未命名" />
        </label>
      </Collapsible>
    </div>
  )
}
for (const section of document.querySelectorAll('section')) {
  createRoot(section.querySelector('.reference')!).render(<Demo keepMounted={section.id === 'keep'} />)
}
