import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import Button from '@lobehub/ui/es/Button/index'
import { Input } from '@lobehub/ui/es/Input/index'
import Select from '@lobehub/ui/es/Select/index'
import { DatePicker } from '@lobehub/ui/es/DatePicker/index'
import { Modal } from '@lobehub/ui/es/Modal/index'
import DropdownMenu from '@lobehub/ui/es/DropdownMenu/index'
import Form from '@lobehub/ui/es/Form/index'
import Table from '@lobehub/ui/es/Table/index'

const samples = {
  Button() {
    const [saved, save] = useState(false)
    return (
      <div className="button-demo">
        <Button variant="primary" onClick={() => save(true)}>
          {saved ? 'Saved' : 'Save'}
        </Button>
        <Button onClick={() => save(false)}>Cancel</Button>
        <Button disabled>Locked</Button>
      </div>
    )
  },
  Input: () => <Input aria-label="Project name" placeholder="Project name" />,
  Select: () => (
    <Select
      defaultValue="Design"
      style={{ width: 160 }}
      options={['Design', 'Engineering', 'Research'].map((value) => ({ value, label: value }))}
    />
  ),
  DatePicker: () => <DatePicker defaultValue={new Date(2026, 5, 18)} format="YYYY-MM-DD" />,
  Modal() {
    const [open, show] = useState(false)
    return (
      <>
        <Button onClick={() => show(true)}>Open dialog</Button>
        <Modal
          open={open}
          title="Publish project?"
          okText="Publish"
          cancelText="Cancel"
          onOk={() => show(false)}
          onCancel={() => show(false)}
        >
          Your team will see this version.
        </Modal>
      </>
    )
  },
  DropdownMenu() {
    const [action, choose] = useState('')
    return (
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <DropdownMenu
          nativeButton
          items={['Duplicate', 'Archive'].map((label) => ({
            key: label,
            label,
            onClick: () => choose(label),
          }))}
        >
          <Button>Actions</Button>
        </DropdownMenu>
        <output>{action}</output>
      </div>
    )
  },
  Form() {
    const [sent, submit] = useState(false)
    return (
      <Form layout="vertical" gap={12} onFinish={() => submit(true)}>
        <Form.Field name="email" label="Email">
          <Input type="email" required placeholder="you@example.com" onChange={() => submit(false)} />
        </Form.Field>
        <div>
          <Button htmlType="submit" variant="primary">
            Submit
          </Button>
        </div>
        {sent && <output>Submitted successfully.</output>}
      </Form>
    )
  },
  Table: () => (
    <Table
      pagination={false}
      size="small"
      rowKey="project"
      dataSource={[
        { project: 'Atlas', owner: 'Mia', tasks: 12 },
        { project: 'Orbit', owner: 'Leo', tasks: 8 },
        { project: 'Nova', owner: 'Ava', tasks: 24 },
      ]}
      columns={[
        { title: 'Project', dataIndex: 'project' },
        { title: 'Owner', dataIndex: 'owner' },
        { title: 'Tasks', dataIndex: 'tasks', sorter: (a, b) => a.tasks - b.tasks },
      ]}
    />
  ),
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
