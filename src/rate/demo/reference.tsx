import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import Rate, { type RateProps } from '@lobehub/ui/es/Rate/index'

export function render(slot: Element, name: string, options: RateProps) {
  function Sample() {
    const [value, setValue] = useState(2.5)
    const [changes, setChanges] = useState(0)
    return (
      <div>
        <Rate
          {...options}
          {...(name === 'Controlled' && { value })}
          {...(name !== 'ReadOnly' && { 'aria-label': name })}
          onChange={(next) => {
            setValue(next)
            setChanges((n) => n + 1)
          }}
        />
        {name === 'Refused' && <output>Requests: {changes}</output>}
      </div>
    )
  }
  createRoot(slot).render(<Sample />)
}
