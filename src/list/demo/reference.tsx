import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import A from '@lobehub/ui/es/A/index'
import GlideHighlight from '@lobehub/ui/es/GlideHighlight/index'
import List from '@lobehub/ui/es/List/index'
import { links, linkStyle, menu, rows, samples } from './samples'

function Menu() {
  const [log, setLog] = useState<string[]>([])
  const record = (text: string) => setLog((old) => [...old, text].slice(-5))
  return (
    <div>
      <List
        {...menu}
        items={rows(() => record('item'))}
        onClick={() => record('list')}
        onActiveChange={(key) => record(`active:${key}`)}
      />
      <small>{log.join(' ') || 'Select a row'}</small>
    </div>
  )
}
export function render(cell: Element, name: 'menu' | 'glide' | keyof typeof samples) {
  const root = createRoot(cell)
  if (name === 'menu') return root.render(<Menu />)
  if (name === 'glide')
    return root.render(
      <GlideHighlight>
        {links.map((text) => (
          <A key={text} href="#glide" data-glide-row="" style={linkStyle}>
            {text}
          </A>
        ))}
      </GlideHighlight>,
    )
  const { items, ...props } = samples[name]
  root.render(<List {...props} items={[...items]} />)
}
