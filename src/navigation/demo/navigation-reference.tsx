import { useState, useSyncExternalStore, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import { FileText } from 'lucide-react'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import Tabs from '@lobehub/ui/es/Tabs/index'
import Breadcrumb from '@lobehub/ui/es/Breadcrumb/index'
import Steps from '@lobehub/ui/es/Steps/index'
import Icon from '@lobehub/ui/es/Icon/index'
import {
  albumTabs,
  compactSteps,
  crumbs,
  failedUpload,
  guide,
  longCrumbs,
  manyTabs,
  progress,
  upload,
} from './navigation-data'
import type { RowName } from './navigation-main'

const panels = albumTabs.map(({ key, label, panel, disabled }) => ({
  key,
  label,
  disabled,
  children: <div>{panel}</div>,
}))
const plain = albumTabs.map(({ key, label, disabled }) => ({ key, label, disabled }))

const compact = matchMedia(compactSteps)
function subscribe(notify: () => void) {
  compact.addEventListener('change', notify)
  return () => compact.removeEventListener('change', notify)
}

// Lobe Tabs can run uncontrolled; holding the key here mirrors the Effect side, whose parent owns it.
function Controlled(props: Omit<Parameters<typeof Tabs>[0], 'activeKey' | 'onChange'>) {
  const [active, setActive] = useState(props.defaultActiveKey ?? 'info')
  return <Tabs {...props} activeKey={active} onChange={setActive} />
}

function Crumbs() {
  const [log, setLog] = useState('No clicks yet')
  return (
    <div>
      <Breadcrumb
        items={[
          {
            title: crumbs.home,
            href: '#home',
            onClick: (e) => {
              if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
              e.preventDefault()
              setLog(`Clicked ${crumbs.home}`)
            },
          },
          { title: crumbs.list, onClick: () => setLog(`Clicked ${crumbs.list}`) },
          { title: crumbs.current },
        ]}
      />
      <div className="log" data-probe="log">
        {log}
      </div>
    </div>
  )
}

const samples: Record<RowName, () => ReactNode> = {
  'tabs-rounded': () => <Controlled items={panels} />,
  'tabs-square': () => (
    <Controlled
      items={plain.map((item, i) => (i === 0 ? { ...item, icon: <Icon icon={FileText} size={16} /> } : item))}
      variant="square"
      size="large"
    />
  ),
  'tabs-point': () => <Controlled items={plain} variant="point" size="small" />,
  'tabs-vertical': () => <Controlled items={panels} orientation="vertical" />,
  'tabs-overflow': () => (
    <div className="narrow">
      <Controlled items={manyTabs} defaultActiveKey="t5" />
    </div>
  ),
  breadcrumb: () => <Crumbs />,
  'breadcrumb-wrap': () => (
    <div className="narrow">
      <Breadcrumb
        items={longCrumbs.map((title, i) =>
          i < longCrumbs.length - 1 ? { title, href: `#${i}` } : { title },
        )}
      />
    </div>
  ),
  steps: function UploadProgress() {
    const narrow = useSyncExternalStore(subscribe, () => compact.matches)
    return (
      <Steps
        items={progress}
        current={1}
        orientation={narrow ? 'vertical' : 'horizontal'}
        aria-label="上传进度"
      />
    )
  },
  'steps-status': () => <Steps items={failedUpload} current={1} orientation="horizontal" />,
  'steps-vertical': () => <Steps items={upload} current={2} orientation="vertical" />,
  'steps-dot': () => <Steps items={upload} current={2} orientation="vertical" variant="dot" />,
  'steps-guide': () => <Steps items={guide} />,
}

export function render(names: readonly RowName[]) {
  for (const name of names) {
    const Sample = samples[name]
    createRoot(document.querySelector(`#${name} .reference`)!).render(
      <MotionProvider motion={motion}>
        <Sample />
      </MotionProvider>,
    )
  }
}
