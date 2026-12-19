import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import EmojiPicker from '@lobehub/ui/es/EmojiPicker/index'
import { customEmojis } from './samples'

function Demo({ name }: { name: string }) {
  const [value, setValue] = useState('🌻')
  const [open, setOpen] = useState(false)
  const [count, setCount] = useState(0)
  const [deleted, setDeleted] = useState(false)
  if (name !== 'Controlled')
    return (
      <div style={{ width: 48 }}>
        <EmojiPicker loading={name === 'Loading'} />
      </div>
    )
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <EmojiPicker
        value={value}
        open={open}
        onOpenChange={setOpen}
        allowDelete
        shape="circle"
        locale="zh-CN"
        customEmojis={customEmojis}
        onChange={(next) => {
          setValue(next)
          setCount((n) => n + 1)
          setDeleted(false)
        }}
        onDelete={() => setDeleted(true)}
      />
      <output>
        {count}
        {deleted ? ' · Deleted' : ''}
      </output>
    </div>
  )
}
export function render() {
  for (const slot of document.querySelectorAll('.reference'))
    createRoot(slot).render(
      <MotionProvider motion={motion}>
        <Demo name={slot.parentElement!.id} />
      </MotionProvider>,
    )
}
