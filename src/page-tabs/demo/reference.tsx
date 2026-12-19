import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import PageTabs from '@lobehub/ui/es/dashboard/PageTabs/PageTabs'
import * as data from './data'
import type { RowName } from './main'

function Sample({ name }: { name: RowName }) {
  const tabs = data[name]
  const [value, setValue] = useState(tabs[0].value)
  return <PageTabs label={name} tabs={tabs} value={value} onChange={setValue} />
}

export function render(names: RowName[]) {
  for (const name of names)
    createRoot(document.querySelector(`#${name} .reference`)!).render(<Sample name={name} />)
}
