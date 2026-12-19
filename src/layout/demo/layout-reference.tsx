import { useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import { Center, Flexbox } from '@lobehub/ui/es/Flex/index'
import Text from '@lobehub/ui/es/Text/index'
import Block from '@lobehub/ui/es/Block/index'
import PageHeader from '@lobehub/ui/es/dashboard/PageHeader/PageHeader'
import type { RowName } from './layout-main'

const chips = ['Draft', 'Getting started', 'Tutorials', 'Examples', 'Reference', 'Archived', 'Favorites']
const long = 'A practical guide to responsive layouts, typography and spacing for screens of all sizes'

const samples: Record<RowName, () => ReactNode> = {
  center: () => (
    <Center width={32} height={32} data-probe="center">
      …
    </Center>
  ),
  stacks: () => (
    <div className="grid3">
      {[8, 12, 16].map((gap) => (
        <Flexbox key={gap} gap={gap} data-probe={`stack-${gap}`}>
          <span className="chip">{`Gap ${gap}`}</span>
          <span className="chip">Second</span>
          <span className="chip">Third</span>
        </Flexbox>
      ))}
    </div>
  ),
  toolbar: () => (
    <Flexbox horizontal align="center" justify="space-between" data-probe="toolbar">
      <Text strong>Documents</Text>
      <button className="btn">Export</button>
    </Flexbox>
  ),
  chips: () => (
    <Flexbox horizontal align="center" gap={8} wrap="wrap" data-probe="chips">
      {chips.map((chip) => (
        <span key={chip} className="chip">
          {chip}
        </span>
      ))}
    </Flexbox>
  ),
  actions: () => (
    <Flexbox horizontal justify="flex-end" gap={8} data-probe="actions">
      <button className="btn">Cancel</button>
      <button className="btn primary">Save</button>
    </Flexbox>
  ),
  section: () => (
    <Flexbox as="section" gap={12} paddingBlock={8} paddingInline={16} data-probe="section">
      <Flexbox horizontal align="center" gap={12} data-probe="section-row">
        <Flexbox flex={1} style={{ minWidth: 0 }} data-probe="flex1">
          <Text ellipsis>{long}</Text>
        </Flexbox>
        <Flexbox width={72} height={32} align="center" justify="center" data-probe="fixed">
          <span className="chip">72px</span>
        </Flexbox>
      </Flexbox>
    </Flexbox>
  ),
  'text-type': () => (
    <Flexbox gap={4} data-probe="text-type">
      <Text type="secondary" fontSize={12} data-probe="secondary">
        Updated 3 minutes ago
      </Text>
      <Text as="p" role="alert" type="danger" fontSize={12} data-probe="danger">
        This file could not be opened.
      </Text>
      <Text type="warning" data-probe="warning">
        Unsaved changes
      </Text>
      <Text type="success" data-probe="success">
        Saved
      </Text>
    </Flexbox>
  ),
  'text-heading': () => (
    <Flexbox gap={8} data-probe="text-heading">
      <Text as="h2" fontSize={16} weight={600} data-probe="h2">
        Document details
      </Text>
      <Text as="p" data-probe="p">
        Paragraph text keeps the theme line height.
      </Text>
      <Text as="p" type="secondary" data-probe="p-secondary">
        Secondary paragraph
      </Text>
      <Text strong data-probe="strong">
        Strong label
      </Text>
    </Flexbox>
  ),
  ellipsis: () => (
    <div className="narrow">
      <Text ellipsis data-probe="plain">
        {long}
      </Text>
      <Text ellipsis={{ tooltipWhenOverflow: true }} data-probe="overflow">
        {long}
      </Text>
      <Text ellipsis={{ tooltipWhenOverflow: true }} data-probe="fits">
        Short name
      </Text>
      <Text type="secondary" fontSize={12} ellipsis data-probe="secondary">
        {long}
      </Text>
    </div>
  ),
  'ellipsis-rows': () => (
    <div className="narrow">
      <Text ellipsis={{ rows: 2 }} data-probe="rows">
        {`${long}. Each example includes a preview and a short explanation.`}
      </Text>
      <Text wordBreak="break-all" fontSize={12} data-probe="break">
        sha256:9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08
      </Text>
    </div>
  ),
  'text-misc': () => (
    <Flexbox gap={8} data-probe="text-misc">
      <Text code data-probe="code">
        README.md
      </Text>
      <Text align="right" data-probe="right">
        128 KB
      </Text>
      <Text weight={500} data-probe="w500">
        Weight 500
      </Text>
    </Flexbox>
  ),
  'block-outlined': () => (
    <Block variant="outlined" padding={16} gap={8} data-probe="block">
      <Text type="secondary">README.md</Text>
      <Text strong fontSize={16}>
        Getting started
      </Text>
    </Block>
  ),
  'block-variants': () => (
    <Flexbox horizontal gap={12} data-probe="variants">
      <Block padding={12} flex={1} data-probe="filled">
        Filled
      </Block>
      <Block variant="borderless" padding={12} flex={1} data-probe="borderless">
        Borderless
      </Block>
      <Block variant="outlined" shadow padding={12} flex={1} data-probe="shadow">
        Shadow
      </Block>
    </Flexbox>
  ),
  'block-clickable': function Clickable() {
    const [count, setCount] = useState(0)
    return (
      <Block
        variant="outlined"
        padding={16}
        gap={4}
        clickable
        onClick={() => setCount(count + 1)}
        data-probe="clickable"
      >
        <Text strong>Open document</Text>
        <Text type="secondary" fontSize={12} data-probe="count">
          {`Clicked ${count} times`}
        </Text>
      </Block>
    )
  },
  'header-full': () => (
    <PageHeader
      title="我的文档"
      description="查看最近编辑和收藏的文档。"
      action={<button className="btn primary">新建文档</button>}
    />
  ),
  'header-title': () => <PageHeader title="Settings" />,
  'header-mark': () => (
    <PageHeader title="Alex" description="Member since 2021" mark={<div className="avatar">A</div>} />
  ),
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
