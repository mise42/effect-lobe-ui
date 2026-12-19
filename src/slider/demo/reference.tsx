import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Slider } from '@lobehub/ui/es/Slider/index'
import type { Sample } from './main'

export function render(node: Element, name: string, sample: Sample) {
  function Demo() {
    const [value, setValue] = useState(sample.value)
    const [last, setLast] = useState(sample.value)
    const [count, setCount] = useState(0)
    return (
      <div>
        <Slider
          {...sample}
          aria-label={name}
          value={value}
          onChange={setValue}
          onChangeComplete={(next) => {
            setLast(next)
            setCount((n) => n + 1)
          }}
        />
        {name === 'Step' && (
          <output>
            Committed: {last} ({count})
          </output>
        )}
      </div>
    )
  }
  createRoot(node).render(<Demo />)
}
