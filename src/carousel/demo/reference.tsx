import { useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import Carousel, { type CarouselProps, type CarouselRef } from '@lobehub/ui/es/Carousel/index'

export function render(slot: Element, name: string, options: CarouselProps, labels: string[]) {
  function Sample() {
    const ref = useRef<CarouselRef>(null)
    const [index, setIndex] = useState(options.defaultIndex ?? 0)
    const [changes, setChanges] = useState(0)
    const [mounted, setMounted] = useState(true)
    const [playing, setPlaying] = useState(true)
    return (
      <div>
        {mounted && (
          <Carousel
            {...options}
            ref={ref}
            aria-label={name}
            autoplay={playing && options.autoplay}
            index={name === 'Controlled' ? index : undefined}
            onIndexChange={(i) => {
              setIndex(i)
              setChanges((n) => n + 1)
            }}
          >
            {labels.map((label) => (
              <div className="panel" key={label}>
                {label}
              </div>
            ))}
          </Carousel>
        )}
        <div className="tools">
          <output>
            {index + 1} / 3 · {changes} changes
          </output>
          {name === 'Loop' && <button onClick={() => ref.current?.goTo(0)}>Reset</button>}
          {name === 'Autoplay' && (
            <>
              <button onClick={() => setPlaying(!playing)}>{playing ? 'Pause' : 'Play'}</button>
              <button
                onClick={() => {
                  setMounted(!mounted)
                  setIndex(0)
                }}
              >
                {mounted ? 'Unmount' : 'Mount'}
              </button>
            </>
          )}
        </div>
      </div>
    )
  }
  createRoot(slot).render(
    <MotionProvider motion={motion}>
      <Sample />
    </MotionProvider>,
  )
}
