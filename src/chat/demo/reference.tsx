import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import ConfigProvider from '@lobehub/ui/es/ConfigProvider/index'
import Button from '@lobehub/ui/es/Button/Button'
import ChatItem from '@lobehub/ui/es/chat/ChatItem/ChatItem'
import ChatList from '@lobehub/ui/es/chat/ChatList/ChatList'
import ChatActionsBar from '@lobehub/ui/es/chat/ChatList/components/ChatActionsBar'
import EditableMessageList from '@lobehub/ui/es/chat/EditableMessageList/EditableMessageList'
import MessageModal from '@lobehub/ui/es/chat/MessageModal/MessageModal'
import TokenTag from '@lobehub/ui/es/chat/TokenTag/TokenTag'
import { answer, assistant, errorText, fewShot, messages, question, time, tokens, user } from './samples'

function Editing() {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(question)
  return (
    <div>
      <Button onClick={() => setEditing(true)}>Edit</Button>
      <ChatItem
        avatar={user}
        editing={editing}
        message={value}
        placement="right"
        primary
        onChange={setValue}
        onEditingChange={setEditing}
      />
      <output>{value}</output>
    </div>
  )
}

function List() {
  const [data, setData] = useState<any[]>(messages.map((m) => ({ ...m })))
  const [log, setLog] = useState('')
  return (
    <div>
      <ChatList
        enableHistoryCount
        historyCount={3}
        data={data}
        // 6.31 draws no text or actions without renderers; pass the defaults through.
        renderMessages={{ default: ({ editableContent }) => editableContent }}
        renderActions={{ default: ChatActionsBar }}
        loadingId="a2"
        onActionsClick={(action, message) => setLog(`${action.key} · ${message.id}`)}
        onMessageChange={(id, content) => setData((d) => d.map((m) => (m.id === id ? { ...m, content } : m)))}
      />
      <output>{log}</output>
    </div>
  )
}

function Few() {
  const [log, setLog] = useState('')
  return (
    <div>
      <EditableMessageList
        dataSources={fewShot.map((m) => ({ ...m }))}
        onChange={(m) => setLog(m.map((x) => `${x.role}:${x.content}`).join(' | '))}
      />
      <output>{log}</output>
    </div>
  )
}

function ModalDemo() {
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState(answer)
  return (
    <div>
      <Button onClick={() => setOpen(true)}>Open message</Button>
      <MessageModal open={open} value={value} text={{ title: 'Message' }} onChange={setValue} onOpenChange={setOpen} />
      <output>{value.split('\n')[0]}</output>
    </div>
  )
}

const rows: Record<string, () => React.ReactNode> = {
  bubble: () => (
    <div className="stack">
      <ChatItem showTitle avatar={assistant} message={answer} time={time} actions={<ChatActionsBar />} />
      <ChatItem avatar={user} message={question} placement="right" primary time={time} />
    </div>
  ),
  docs: () => <ChatItem showTitle avatar={assistant} message={answer} time={time} variant="docs" actions={<ChatActionsBar />} />,
  states: () => (
    <div className="stack">
      <ChatItem loading avatar={assistant} />
      <ChatItem avatar={assistant} error={{ title: errorText.title }} errorMessage={errorText.detail} />
    </div>
  ),
  editing: () => <Editing />,
  list: () => <List />,
  token: () => (
    <div style={{ display: 'flex', gap: 12 }}>
      {tokens.map((t, i) => (
        <TokenTag key={i} showInfo {...t} />
      ))}
    </div>
  ),
  'few-shot': () => <Few />,
  modal: () => <ModalDemo />,
}

export function render() {
  for (const [id, Row] of Object.entries(rows)) {
    createRoot(document.querySelector(`#${id} .reference`)!).render(
      <ConfigProvider motion={motion} enableCustomFonts={false}>
        <Row />
      </ConfigProvider>,
    )
  }
}
