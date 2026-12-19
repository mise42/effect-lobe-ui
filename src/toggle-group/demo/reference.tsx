import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import ToggleGroup from '@lobehub/ui/es/ToggleGroup/index'
import { options, formats, locked } from './samples'

function Sample({ name }: { name: string }) {
  const [values, setValues] = useState([name === 'Multiple' ? 'italic' : name === 'Single' ? 'left' : 'grid'])
  const [changes, setChanges] = useState(0)
  function change(next: string[]) {
    setValues(next)
    setChanges((n) => n + 1)
  }
  return (
    <div>
      {name === 'Multiple' ? (
        <ToggleGroup multiple options={formats} value={values} onChange={change} />
      ) : (
        <ToggleGroup
          {...(name === 'Single'
            ? { options }
            : { options: locked, disabled: true, variant: 'borderless', size: 'small' })}
          value={values[0]}
          onChange={(v) => change([v])}
        />
      )}
      <output>
        {values.join(', ') || 'none'} · {changes} changes
      </output>
    </div>
  )
}
for (const cell of document.querySelectorAll('.reference'))
  createRoot(cell).render(<Sample name={cell.parentElement!.id} />)
