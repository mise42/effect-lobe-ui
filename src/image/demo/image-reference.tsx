import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import Image from '@lobehub/ui/es/Image/index'
import Button from '@lobehub/ui/es/Button/index'
import { broken, sunrise, twilight } from './image-data'

const size = { width: 216, height: 144, objectFit: 'cover' } as const

function Fallback() {
  const [failed, setFailed] = useState(true)
  return (
    <div style={{ display: 'grid', justifyItems: 'start', gap: 12 }}>
      <Image {...size} src={failed ? broken : sunrise.src} alt="远山" />
      <Button onClick={() => setFailed(!failed)}>{failed ? '恢复图片' : '图片失效'}</Button>
    </div>
  )
}

export function render() {
  const samples = {
    Preview: <Image {...size} {...sunrise} />,
    Original: (
      <Image {...size} src={twilight.src} alt={twilight.alt} preview={{ src: twilight.previewSrc }} />
    ),
    Fallback: <Fallback />,
  }
  for (const [id, sample] of Object.entries(samples)) {
    createRoot(document.querySelector(`#${id} .reference`)!).render(
      <MotionProvider motion={motion}>
        <div>{sample}</div>
      </MotionProvider>,
    )
  }
}
