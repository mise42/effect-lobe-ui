// LobeChat's Thinking fold and tool call row (lobehub/lobe-chat, MIT), rebuilt from its source with
// Lobe UI 6.31 because the app is not a package: same components, same StyleX values inline.
import { useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import {
  AlertTriangle,
  AtomIcon,
  Ban,
  Check,
  CornerUpRight,
  HandIcon,
  LucideBug,
  LucideBugOff,
  PauseIcon,
  Trash2,
  WrapText,
  X,
} from 'lucide-react'
import ConfigProvider from '@lobehub/ui/es/ConfigProvider/index'
import Accordion from '@lobehub/ui/es/Accordion/index'
import ActionIcon from '@lobehub/ui/es/ActionIcon/index'
import Alert from '@lobehub/ui/es/Alert/index'
import Block from '@lobehub/ui/es/Block/index'
import Button from '@lobehub/ui/es/Button/index'
import CopyButton from '@lobehub/ui/es/CopyButton/index'
import Divider from '@lobehub/ui/es/Divider/index'
import ElapsedTime from '@lobehub/ui/es/ElapsedTime/index'
import { Flexbox } from '@lobehub/ui/es/Flex/index'
import Icon from '@lobehub/ui/es/Icon/index'
import Markdown from '@lobehub/ui/es/Markdown/index'
import Skeleton from '@lobehub/ui/es/Skeleton/index'
import Spin from '@lobehub/ui/es/Spin/index'
import Text from '@lobehub/ui/es/Text/index'
import { cssVar } from '@lobehub/ui/es/styles/index'
import {
  errorText,
  readArgs,
  reasoning,
  reasoningDone,
  rejectedReason,
  searchArgs,
  searchResult,
  shellArgs,
  streamingArgs,
} from './samples'

const STEP = {
  loose: { trigger: { paddingBlock: 4, paddingInline: 4 } },
  compact: {
    action: { paddingBlock: 0, paddingInlineEnd: 0 },
    header: { background: 'transparent' },
    trigger: { fontSize: 12, paddingBlock: 1, paddingInline: 0 },
  },
}

function StepStatusBox({ compact, children }: { compact?: boolean; children: ReactNode }) {
  const size = compact ? 16 : 24
  return (
    <Block
      horizontal
      align="center"
      className="ref-agent-status"
      flex="none"
      gap={4}
      height={size}
      justify="center"
      style={{ fontSize: compact ? 13 : 12 }}
      variant={compact ? 'borderless' : 'outlined'}
      width={size}
    >
      {children}
    </Block>
  )
}

function Thinking({
  content,
  thinking,
  duration,
  loading,
  error,
  latest,
  initialOpen,
}: {
  content?: string
  thinking?: boolean
  duration?: number
  loading?: boolean
  error?: boolean
  latest?: string
  initialOpen?: boolean
}) {
  const [open, setOpen] = useState(!!initialOpen)
  const [retries, setRetries] = useState(0)
  return (
    <div>
      <Accordion
        className="ref-agent-thinking"
        gap={8}
        indicatorPlacement="inline"
        styles={STEP.loose}
        value={open ? ['thinking'] : []}
        onValueChange={(keys) => setOpen(keys.length > 0)}
        items={[
          {
            key: 'thinking',
            title: (
              <Flexbox horizontal align="center" className="ref-agent-thinking__title" gap={6}>
                <StepStatusBox>
                  {thinking ? (
                    <Spin size="small" style={{ color: cssVar.colorTextDescription }} />
                  ) : (
                    <Icon color={open ? cssVar.purple : cssVar.colorTextDescription} icon={AtomIcon} />
                  )}
                </StepStatusBox>
                {thinking ? (
                  <Text shiny as="span" className="ref-agent-thinking__status" style={{ flex: 'none' }}>
                    Deep thinking...
                  </Text>
                ) : (
                  <Text type="secondary">
                    {duration ? `Deeply thought (in ${(duration / 1000).toFixed(1)} seconds)` : 'Deeply thought'}
                  </Text>
                )}
                {latest && (
                  <span
                    className="ref-agent-thinking__latest"
                    style={{
                      overflow: 'hidden',
                      minWidth: 0,
                      paddingInlineStart: 8,
                      borderInlineStart: `1px solid ${cssVar.colorBorderSecondary}`,
                      color: cssVar.colorTextTertiary,
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {latest}
                  </span>
                )}
              </Flexbox>
            ),
            children: (
              <div
                className="ref-agent-thinking__scroll"
                style={{
                  overflow: 'auto',
                  maxHeight: 'min(40vh, 320px)',
                  paddingBlockEnd: 8,
                  paddingInline: 8,
                  color: cssVar.colorTextDescription,
                }}
              >
                {loading && !content ? (
                  <Skeleton height={48} width="100%" />
                ) : error && !content ? (
                  <Flexbox horizontal align="center" gap={4} paddingBlock={4}>
                    <Text type="secondary">Couldn't load the thinking process</Text>
                    <Button size="small" variant="link" onClick={() => setRetries((n) => n + 1)}>
                      Retry
                    </Button>
                  </Flexbox>
                ) : (
                  <Markdown variant="chat">{content ?? ''}</Markdown>
                )}
              </div>
            ),
          },
        ]}
      />
      {error && <output>retry × {retries}</output>}
    </div>
  )
}

type Status = 'streaming' | 'running' | 'success' | 'error' | 'pending' | 'rejected' | 'skipped' | 'aborted'

const statusIcon = (status: Status) => {
  switch (status) {
    case 'aborted':
      return <Icon color={cssVar.colorTextTertiary} icon={PauseIcon} />
    case 'rejected':
      return <Icon color={cssVar.colorTextTertiary} icon={Ban} />
    case 'skipped':
      return <Icon color={cssVar.colorTextTertiary} icon={CornerUpRight} />
    case 'error':
      return <Icon color={cssVar.colorError} icon={X} />
    case 'pending':
      return <Icon color={cssVar.colorInfo} icon={HandIcon} />
    case 'success':
      return <Icon color={cssVar.colorSuccess} icon={Check} />
    default:
      return <Spin size="small" variant="network" />
  }
}

const keywordOf = (args: string) => {
  try {
    const value = JSON.parse(args)
    return value.query ?? value.command ?? value.file_path?.split('/').pop()
  } catch {
    return 'weather.example.org'
  }
}

function Arguments({ args, result }: { args: string; result?: string }) {
  const [wrap, setWrap] = useState(false)
  let rows: [string, string][] = []
  let loading = false
  try {
    rows = Object.entries(JSON.parse(args)).map(([k, v]) => [k, String(v)])
  } catch {
    loading = true
    rows = [
      ['url', 'https://weather.example.org/north'],
      ['units', 'met'],
    ]
  }
  return (
    <Block className="ref-agent-tool__block" variant="outlined" width="100%">
      <Flexbox
        horizontal
        align="center"
        className="ref-agent-tool__block-head"
        gap={4}
        justify="space-between"
        paddingBlock={8}
        paddingInline={16}
      >
        <Text>Arguments</Text>
        <ActionIcon
          active={wrap}
          icon={WrapText}
          size="small"
          title={wrap ? 'Disable word wrap' : 'Enable word wrap'}
          onClick={() => setWrap((w) => !w)}
        />
      </Flexbox>
      <Divider style={{ marginBlock: 0 }} />
      <Flexbox paddingBlock={4} paddingInline={16}>
        {rows.map(([key, value]) => (
          <Flexbox horizontal align="center" key={key} style={{ overflow: 'hidden' }}>
            <Flexbox className="ref-agent-tool__arg-key" flex="none" paddingBlock={4} width={140}>
              <Text
                ellipsis
                className={loading ? 'ref-agent-tool__arg-label' : 'ref-agent-tool__arg-label'}
                shiny={loading || undefined}
                style={{
                  color: loading ? `color-mix(in srgb, ${cssVar.colorText} 33%, transparent)` : cssVar.colorTextSecondary,
                }}
              >
                {key}
              </Text>
            </Flexbox>
            <Flexbox horizontal align="center" flex={1} justify="flex-start" paddingBlock={4} paddingInline={16} style={{ overflow: 'hidden' }}>
              {/* LobeChat's CopyableLabel */}
              <Flexbox horizontal align="center" gap={4} style={{ overflow: 'hidden', position: 'relative', width: '100%' }}>
                <Text
                  className="ref-agent-tool__arg-text"
                  ellipsis={!wrap}
                  style={
                    wrap
                      ? { color: 'inherit', flex: 1, fontFamily: 'inherit', fontSize: 'inherit', margin: 0, minWidth: 0, overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' }
                      : { color: 'inherit', fontFamily: 'inherit', fontSize: 'inherit', margin: 0, overflow: 'hidden', width: '100%' }
                  }
                >
                  {value}
                </Text>
                <CopyButton content={value} size="small" style={{ opacity: 0 }} />
              </Flexbox>
            </Flexbox>
          </Flexbox>
        ))}
      </Flexbox>
      {result && (
        <>
          <Divider style={{ marginBlock: 0 }} />
          <Flexbox paddingBlock="8px 0" paddingInline={16}>
            <Text>Response</Text>
          </Flexbox>
          <pre className="ref-agent-tool__code" style={{ margin: 0, padding: '8px 16px', fontSize: 12 }}>
            {JSON.stringify(JSON.parse(result), null, 2)}
          </pre>
        </>
      )}
    </Block>
  )
}

function Note({ icon, color, children }: { icon: typeof Ban; color: string; children: ReactNode }) {
  return (
    <Flexbox className="ref-agent-tool__note" gap={8} style={{ paddingBlock: 8, paddingInline: 6 }}>
      <Flexbox horizontal align="center" gap={8}>
        <Icon color={color} icon={icon} />
        <div style={{ color: cssVar.colorTextSecondary }}>{children}</div>
      </Flexbox>
    </Flexbox>
  )
}

function Tool({
  name,
  status,
  args,
  result,
  error,
  compact,
  initialOpen,
}: {
  name: string
  status: Status
  args: string
  result?: string
  error?: string
  compact?: boolean
  initialOpen?: boolean
}) {
  const [open, setOpen] = useState(!!initialOpen)
  const [debug, setDebug] = useState(false)
  const [log, setLog] = useState('')
  const loading = status === 'streaming' || status === 'running'
  const keyword = keywordOf(args)
  const detail =
    status === 'rejected' ? (
      <Note color={cssVar.colorWarning} icon={AlertTriangle}>
        This tool call was rejected: {rejectedReason}
      </Note>
    ) : status === 'aborted' ? (
      <Note color={cssVar.colorTextTertiary} icon={PauseIcon}>
        You canceled this tool call
      </Note>
    ) : status === 'skipped' ? (
      <Note color={cssVar.colorTextTertiary} icon={CornerUpRight}>
        You skipped this step
      </Note>
    ) : (
      <>
        {error && <Alert title={error} type="error" />}
        <Arguments args={args} result={result} />
        {status === 'pending' && (
          <Flexbox horizontal align="center" gap={8} justify="space-between" style={{ paddingInline: 4 }}>
            <Text type="secondary">This tool call needs your approval</Text>
            <Flexbox horizontal gap={8}>
              <Button size="small" onClick={() => setLog('reject')}>
                Reject
              </Button>
              <Button size="small" type="primary" onClick={() => setLog('approve')}>
                Approve
              </Button>
            </Flexbox>
          </Flexbox>
        )}
      </>
    )
  return (
    <div className="ref-agent-tool" data-status={status}>
      <Accordion
        indicatorPlacement="inline"
        styles={compact ? STEP.compact : STEP.loose}
        value={open || status === 'pending' ? [name] : []}
        onValueChange={(value) => setOpen(value.includes(name))}
        items={[
          {
            key: name,
            action: (
              <>
                <ActionIcon
                  active={debug}
                  icon={debug ? LucideBugOff : LucideBug}
                  size="small"
                  title={debug ? 'Debug off' : 'View tool call info'}
                  onClick={() => setDebug((d) => !d)}
                />
                <ActionIcon danger icon={Trash2} size="small" title="Delete call" onClick={() => setLog('delete')} />
              </>
            ),
            title: (
              <Flexbox allowShrink horizontal align="center" className="ref-agent-tool__inspector" gap={6}>
                <StepStatusBox compact={compact}>{statusIcon(status)}</StepStatusBox>
                <div
                  className="ref-agent-tool__title"
                  style={{
                    overflow: 'hidden',
                    display: 'flex',
                    gap: 6,
                    alignItems: 'center',
                    minWidth: 0,
                    paddingBlock: 1,
                    color: status === 'aborted' ? cssVar.colorTextQuaternary : cssVar.colorTextDescription,
                    whiteSpace: 'nowrap',
                  }}
                >
                  <Text
                    as="span"
                    className="ref-agent-tool__label"
                    shiny={loading || undefined}
                    style={{
                      flex: 'none',
                      ...(compact && status !== 'aborted' && { fontWeight: 500, color: cssVar.colorText }),
                    }}
                  >
                    {name}
                  </Text>
                  {keyword && (
                    <span
                      className="ref-agent-tool__keyword"
                      style={{
                        overflow: 'hidden',
                        flex: '0 1 auto',
                        minWidth: 0,
                        fontFamily: cssVar.fontFamilyCode,
                        fontSize: compact ? 11 : 12,
                        color: compact ? cssVar.colorTextSecondary : cssVar.colorTextTertiary,
                        textOverflow: 'ellipsis',
                        ...(compact && {
                          paddingBlock: 1,
                          paddingInline: 5,
                          borderRadius: 4,
                          lineHeight: '16px',
                          backgroundColor: cssVar.colorFillTertiary,
                        }),
                      }}
                    >
                      {keyword}
                    </span>
                  )}
                </div>
                {status === 'running' && (
                  <Text
                    as="span"
                    className="ref-agent-tool__time"
                    fontSize={12}
                    style={{ flexShrink: 0, whiteSpace: 'nowrap' }}
                    type="secondary"
                  >
                    <ElapsedTime running startTime={Date.now()} />
                  </Text>
                )}
              </Flexbox>
            ),
            children: (
              <Flexbox gap={8} paddingBlock={8}>
                {detail}
                <Divider dashed style={{ marginBottom: 0, marginTop: 8 }} />
              </Flexbox>
            ),
          },
        ]}
      />
      <output>{log || (debug ? 'debug on' : '')}</output>
    </div>
  )
}

const rows: Record<string, () => ReactNode> = {
  thinking: () => (
    <div className="stack">
      <Thinking
        initialOpen
        thinking
        content={reasoning}
        latest="I should check the trail conditions first."
      />
      <Thinking content={reasoningDone} duration={3240} />
      <Thinking initialOpen content={reasoningDone} />
      <Thinking initialOpen loading />
      <Thinking error initialOpen />
    </div>
  ),
  tools: () => (
    <div className="stack">
      <Tool args={streamingArgs} initialOpen name="fetch_forecast" status="streaming" />
      <Tool args={shellArgs} name="run_command" status="running" />
      <Tool args={searchArgs} initialOpen name="search_trails" result={searchResult} status="success" />
      <Tool args={searchArgs} error={errorText} initialOpen name="get_forecast" status="error" />
    </div>
  ),
  intervention: () => (
    <div className="stack">
      <Tool args={shellArgs} name="run_command" status="pending" />
      <Tool args={shellArgs} initialOpen name="run_command" status="rejected" />
      <Tool args={readArgs} initialOpen name="read_file" status="skipped" />
      <Tool args={readArgs} initialOpen name="read_file" status="aborted" />
    </div>
  ),
  compact: () => (
    <div className="stack">
      <Tool compact args={searchArgs} name="search_trails" result={searchResult} status="success" />
      <Tool compact args={shellArgs} name="run_command" status="running" />
      <Tool compact args={readArgs} name="read_file" status="aborted" />
    </div>
  ),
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
