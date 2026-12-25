import { useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import { Globe, Paperclip, Settings } from 'lucide-react'
import ConfigProvider from '@lobehub/ui/es/ConfigProvider/index'
import ActionIcon from '@lobehub/ui/es/ActionIcon/ActionIcon'
import Tag from '@lobehub/ui/es/Tag/Tag'
import BackBottom from '@lobehub/ui/es/chat/BackBottom/BackBottom'
import ChatHeader from '@lobehub/ui/es/chat/ChatHeader/index'
import ChatHeaderTitle from '@lobehub/ui/es/chat/ChatHeader/ChatHeaderTitle'
import ChatInputArea from '@lobehub/ui/es/chat/ChatInputArea/index'
import ChatInputActionBar from '@lobehub/ui/es/chat/ChatInputArea/components/ChatInputActionBar'
import ChatSendButton from '@lobehub/ui/es/chat/ChatInputArea/components/ChatSendButton'
import TokenTag from '@lobehub/ui/es/chat/TokenTag/TokenTag'
import { lines, placeholder } from './samples'

function Header() {
  const [n, setN] = useState(0)
  return (
    <div>
      <div className="header-stage">
        <ChatHeader
          showBackButton
          onBackClick={() => setN((x) => x + 1)}
          left={
            <ChatHeaderTitle
              title="Atlas"
              desc="Plans hikes and checks the weather"
              tag={<Tag size="small">gpt-4o</Tag>}
            />
          }
          right={<ActionIcon icon={Settings} title="Settings" />}
        />
      </div>
      <output>back × {n}</output>
    </div>
  )
}

function Input({ initialExpand }: { initialExpand: boolean }) {
  const [value, setValue] = useState('')
  const [sent, setSent] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [expand, setExpand] = useState(initialExpand)
  const send = () => {
    if (!value.trim()) return
    setSent((s) => [...s, value])
    setValue('')
    setLoading(true)
  }
  return (
    <div>
      {initialExpand && (
        <button type="button" onClick={() => setExpand((e) => !e)}>
          {expand ? 'Collapse' : 'Expand'}
        </button>
      )}
      <div className={initialExpand ? 'stage short' : 'stage'}>
        <ChatInputArea
          expand={expand}
          setExpand={setExpand}
          value={value}
          loading={loading}
          placeholder={placeholder}
          onInput={setValue}
          onSend={send}
          heights={{ inputHeight: 180, minHeight: 140, maxHeight: 260 }}
          topAddons={
            <ChatInputActionBar
              leftAddons={[
                <ActionIcon key="a" icon={Paperclip} size="small" title="Attach" />,
                <ActionIcon key="b" icon={Globe} size="small" title="Search the web" />,
              ]}
              rightAddons={<TokenTag showInfo value={1200} maxValue={8000} />}
            />
          }
          bottomAddons={<ChatSendButton loading={loading} onSend={send} onStop={() => setLoading(false)} />}
        />
      </div>
      <output>{sent.join(' | ')}</output>
    </div>
  )
}

function Send() {
  const [log, setLog] = useState('')
  return (
    <div>
      <ChatSendButton onSend={() => setLog('send')} texts={{ send: 'Send', warp: 'New line' }} />
      <ChatSendButton loading onStop={() => setLog('stop')} />
      <output>{log}</output>
    </div>
  )
}

function Back() {
  const ref = useRef<HTMLDivElement>(null)
  const [n, setN] = useState(0)
  return (
    <div>
      <div className="scroll-frame">
        <div className="scroller" ref={ref}>
          {lines.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
        <BackBottom target={ref} visibilityHeight={100} onClick={() => setN((x) => x + 1)} />
      </div>
      <output>clicked × {n}</output>
    </div>
  )
}

const rows: Record<string, () => React.ReactNode> = {
  header: () => <Header />,
  panel: () => <Input initialExpand={false} />,
  expand: () => <Input initialExpand />,
  send: () => <Send />,
  back: () => <Back />,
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
