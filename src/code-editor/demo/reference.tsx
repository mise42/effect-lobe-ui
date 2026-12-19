import CodeEditor from '@lobehub/ui/es/CodeEditor/index'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { initial, snippet } from './data'

function Sample() {
  const [value, setValue] = useState(initial)
  const [edits, setEdits] = useState(0)
  const [plain, setPlain] = useState('')
  return (
    <div className="editor-samples">
      <CodeEditor
        aria-label="JavaScript"
        language="javascript"
        variant="outlined"
        height={128}
        value={value}
        onValueChange={(v) => {
          setValue(v)
          setEdits((n) => n + 1)
        }}
      />
      <CodeEditor
        aria-label="Plain text"
        language="text"
        variant="filled"
        placeholder="输入代码…"
        value={plain}
        onValueChange={setPlain}
      />
      <CodeEditor
        {...{ readOnly: true }}
        aria-label="Read only"
        language="text"
        value={snippet}
        onValueChange={() => {}}
      />
      <div>
        <button
          onClick={() => {
            setValue(initial)
            setEdits(0)
          }}
        >
          Reset
        </button>{' '}
        · {edits} edits
      </div>
    </div>
  )
}

export function render() {
  createRoot(document.querySelector('#CodeEditor .reference')!).render(<Sample />)
}
