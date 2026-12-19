import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import { AutoComplete } from '@lobehub/ui/es/AutoComplete/index'
import Button from '@lobehub/ui/es/Button/index'
import { search, states } from './samples'

function Controlled() {
  const [value, setValue] = useState('')
  const [open, setOpen] = useState(false)
  const [changes, change] = useState(0)
  const [searches, count] = useState(0)
  const [query, setQuery] = useState('')
  return (
    <div className="examples">
      <AutoComplete
        {...search}
        value={value}
        open={open}
        onOpenChange={setOpen}
        onChange={(v) => {
          setValue(v)
          change((n) => n + 1)
        }}
        onSearch={(v) => {
          setQuery(v)
          count((n) => n + 1)
        }}
      />
      <output>
        更改 {changes} · 搜索 {searches}：{query}
      </output>
      <Button
        onClick={() => {
          setValue('上海')
          setOpen(false)
        }}
      >
        设为上海
      </Button>
    </div>
  )
}
createRoot(document.querySelector('#Controlled .reference')!).render(
  <MotionProvider motion={motion}>
    <Controlled />
  </MotionProvider>,
)
createRoot(document.querySelector('#States .reference')!).render(
  <div className="examples">
    {states.map((props, i) => (
      <AutoComplete key={i} {...props} />
    ))}
  </div>,
)
