import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import ColorSwatches from '@lobehub/ui/es/ColorSwatches/index'
import { ColorPicker } from '@lobehub/ui/es/ColorPicker/index'
import { initial, presets, swatches, triggers } from './samples'

function Demo({ name }: { name: string }) {
  const [value, setValue] = useState(initial)
  const [last, setLast] = useState(initial)
  const [count, setCount] = useState(0)
  if (name in swatches) return <ColorSwatches {...swatches[name as keyof typeof swatches]} />
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
      {name === 'Alpha' ? (
        <>
          <ColorPicker
            alpha
            showText
            value={value}
            presets={presets}
            onChange={setValue}
            onChangeComplete={(next) => {
              setLast(next)
              setCount((n) => n + 1)
            }}
          />
          <output>
            {last} · {count}
          </output>
        </>
      ) : (
        triggers.map((props, i) => <ColorPicker key={i} {...props} disabled={name === 'Disabled'} />)
      )}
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
