import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import HotkeyInput, { type HotkeyInputProps } from '@lobehub/ui/es/HotkeyInput/index'

export function render(slot: Element, name: string, options: HotkeyInputProps) {
  function Sample() {
    const [value, setValue] = useState(options.value ?? '')
    return <HotkeyInput {...options} value={name === 'Fixed' ? options.value : value} onChange={setValue} />
  }
  createRoot(slot).render(
    <MotionProvider motion={motion}>
      <Sample />
    </MotionProvider>,
  )
}
