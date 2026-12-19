import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import { motion } from 'motion/react'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import CopyButton from '@lobehub/ui/es/CopyButton/index'

function Sample() {
  const [result, setResult] = useState('')
  const content = 'Hello, 世界!'
  return (
    <div className="button-demo" style={{ alignItems: 'center' }}>
      {content}
      <CopyButton content={content} onClick={() => setResult('Copied')} />
      <CopyButton content={content} size="small" disabled />
      <output>{result}</output>
    </div>
  )
}
createRoot(document.querySelector('.reference')!).render(
  <MotionProvider motion={motion}>
    <Sample />
  </MotionProvider>,
)
