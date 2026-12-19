import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import Button from '@lobehub/ui/es/Button/index'
import { TextArea } from '@lobehub/ui/es/Input/index'
import { Flexbox } from '@lobehub/ui/es/Flex/index'

const samples = {
  TextArea() {
    const [note, setNote] = useState('')
    return (
      <Flexbox gap={12}>
        <TextArea
          id="reference-message-note"
          aria-label="留言"
          maxLength={500}
          autoSize={{ minRows: 2, maxRows: 6 }}
          placeholder="输入留言内容"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <Flexbox horizontal justify="flex-end" gap={8}>
          <Button disabled={!note.trim()}>发送</Button>
        </Flexbox>
        <TextArea aria-label="必填说明" rows={3} aria-required aria-invalid value="" onChange={() => {}} />
        <TextArea aria-label="禁用示例" disabled value="不可编辑的留言" onChange={() => {}} />
      </Flexbox>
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
