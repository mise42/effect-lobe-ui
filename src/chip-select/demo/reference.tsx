import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import ChipSelect from '@lobehub/ui/es/ChipSelect/index'
import { report, samples } from './samples'

function Sample({ name, ...sample }: (typeof samples)[number]) {
  const [value, setValue] = useState(sample.value ?? sample.defaultValue ?? [])
  const [changes, setChanges] = useState(0)
  return (
    <div>
      <ChipSelect
        {...sample}
        value={name === 'Controlled' ? value : sample.value}
        onChange={(next) => {
          setValue(next)
          setChanges((n) => n + 1)
        }}
      />
      <output>{report(value, changes)}</output>
    </div>
  )
}
for (const sample of samples)
  createRoot(document.querySelector(`#${sample.name} .reference`)!).render(<Sample {...sample} />)
