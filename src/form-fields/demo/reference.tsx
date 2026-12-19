import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { FormDivider, FormField, FormGroup, FormTitle } from '@lobehub/ui/es/Form/index'

function Demo({ row }: { row: string }) {
  const [active, setActive] = useState(false)
  switch (row) {
    case 'FormTitle':
      return <FormTitle avatar="✦" title="Workspace" tag="New" desc="Shared preferences" />
    case 'FormDivider':
      return <FormDivider />
    case 'FormField':
      return (
        <div>
          <FormField name="name" label="Name" desc="Required" required minWidth={160}>
            <input defaultValue="Atlas" />
          </FormField>
          <FormField label="Hidden" divider hidden>
            <input />
          </FormField>
          <FormField name="code" label="Code" layout="vertical" disabled divider variant="outlined">
            <input disabled defaultValue="AT-01" />
          </FormField>
        </div>
      )
    case 'FormGroup':
      return (
        <FormGroup
          variant="outlined"
          title="Details"
          desc="Optional"
          extra={
            <button type="button" onClick={() => setActive(!active)}>
              {active ? 'Enable' : 'Disable'}
            </button>
          }
        >
          <FormField name="note" label="Note" disabled={active}>
            <input disabled={active} />
          </FormField>
        </FormGroup>
      )
    case 'Controlled':
      return (
        <FormGroup variant="filled" title="Appearance" active={active} onCollapse={setActive}>
          System theme
        </FormGroup>
      )
    default:
      return (
        <FormGroup title="General">
          <FormDivider visible={false} />
          Default settings
        </FormGroup>
      )
  }
}

export function render() {
  for (const slot of document.querySelectorAll('section .reference')) {
    createRoot(slot).render(<Demo row={slot.parentElement!.id} />)
  }
}
