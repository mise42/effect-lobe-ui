import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import Button from '@lobehub/ui/es/Button/index'
import EditableText from '@lobehub/ui/es/EditableText/index'

const samples = {
  Basic() {
    const [value, setValue] = useState('项目文档标题')
    const [commits, setCommits] = useState(0)
    const [editing, setEditing] = useState(false)
    return (
      <div className="demo-stack">
        <EditableText
          value={value}
          onChange={(next) => {
            setValue(next)
            setCommits((c) => c + 1)
          }}
          onEditingChange={setEditing}
          inputProps={{ placeholder: '输入标题', 'aria-label': '文档标题' }}
        />
        <output className="demo-status">
          当前值：{value} · 提交 {commits} 次 · 编辑态：{editing ? '开' : '关'}
        </output>
      </div>
    )
  },
  Variants() {
    const [workspace, setWorkspace] = useState('工作区名称')
    const [bio, setBio] = useState('团队简介')
    return (
      <div className="demo-stack">
        <EditableText
          size="middle"
          variant="outlined"
          value={workspace}
          onChange={setWorkspace}
          inputProps={{ placeholder: '输入工作区名称', 'aria-label': '工作区名称' }}
        />
        <EditableText
          size="large"
          variant="filled"
          value={bio}
          onChange={setBio}
          inputProps={{ placeholder: '输入团队简介', 'aria-label': '团队简介' }}
        />
      </div>
    )
  },
  Controlled() {
    const [value, setValue] = useState('受控标题')
    const [commits, setCommits] = useState(0)
    const [editing, setEditing] = useState(false)
    return (
      <div className="demo-stack">
        <div className="demo-row">
          <Button onClick={() => setEditing((e) => !e)}>{editing ? '退出编辑' : '外部开启编辑'}</Button>
        </div>
        <EditableText
          value={value}
          editing={editing}
          showEditIcon={false}
          onChange={(next) => {
            setValue(next)
            setCommits((c) => c + 1)
          }}
          onEditingChange={setEditing}
          inputProps={{ placeholder: '输入受控标题', 'aria-label': '受控标题' }}
        />
        <output className="demo-status">
          当前值：{value} · 提交 {commits} 次 · 编辑态：{editing ? '开' : '关'}
        </output>
      </div>
    )
  },
}

export function render(names: readonly (keyof typeof samples)[]) {
  for (const name of names) {
    const Sample = samples[name]
    createRoot(document.querySelector(`#${name} .reference`)!).render(
      <MotionProvider motion={motion}>
        <Sample />
      </MotionProvider>,
    )
  }
}
