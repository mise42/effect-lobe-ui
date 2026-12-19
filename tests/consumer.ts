import type { Html } from 'effect/ui/html'
import {
  ActionIcon,
  Button,
  Confirm,
  Drawer,
  Empty,
  Form,
  ImagePreview,
  Input,
  Progress,
  Segmented,
  Skeleton,
  SortableList,
  Spin,
  Table,
  Select,
  DropdownMenu,
  Modal,
  TextArea,
  ToastHost,
  Tooltip,
  toast,
} from 'effect-lobe-ui'

const picker = Select('Color')
const menu = DropdownMenu('Options')

export function view(h: Html.H<string>) {
  const field = Input(h, { value: '', placeholder: 'Name', onUpdate: ({ value }) => value })
  const items = [{ value: 'blue', label: 'Blue' }]
  const onEmit = { Picked: ({ value }: { value: string }) => value }
  // @ts-expect-error NoInfer must keep the host message type fixed.
  Button(h, { label: 'Save', onPress: 42 })
  return h.div(
    SortableList(h, {
      items: [{ id: 1, title: 'Blue' }],
      onChange: (rows) => rows.map((row) => row.title).join(','),
      renderItem: (row, { Item, DragHandle }) => {
        // @ts-expect-error The item must keep its inferred shape, not widen to any.
        row.missing
        return Item({ children: [DragHandle({ className: 'handle' }), row.title] })
      },
    }),
    Input(h, { value: '', variant: 'outlined', onUpdate: ({ value }) => value }),
    Segmented(h, { options: items, value: 'blue', onChange: (value) => value }),
    Tooltip(h, {
      open: false,
      onOpenChange: String,
      title: ['Edit'],
      trigger: ActionIcon(h, { label: 'Edit', icon: [['path', { d: 'M0 0' }]] }),
    }),
    ToastHost(h, { content: [h.div('Content')] }),
    ImagePreview(h, { props: { src: '/photo.jpg', alt: 'Photo' } }),
    Drawer(h, { open: false, content: ['Content'], onClose: 'close' }),
    Confirm(h, {
      props: { action: 'save', trigger: 'Save', title: 'Save?' },
      onEmit: { Confirmed: ({ action }) => action, Cancelled: () => 'cancel' },
    }),
    Spin(h, { content: h.span('Content') }),
    Skeleton(h, { label: 'Loading' }),
    Progress(h, { percent: null, label: 'Loading' }),
    Empty(h, { title: 'Empty', action: { label: 'Add', onPress: 'add' } }),
    picker(h, { props: { items }, onEmit }),
    menu(h, { props: { items }, onEmit }),
    TextArea(h, { value: '' }),
    Modal(h, {
      props: { title: 'Title', description: 'Description', confirmText: 'OK' },
      onEmit: { Cancelled: () => 'cancel', Confirmed: () => 'confirm' },
    }),
    Button(h, { label: 'Save' }),
    Button(h, { label: 'Saving', loading: true, icon: h.span('…') }),
    Form(h, { fields: field, onSubmit: () => 'submit' }),
    Table(h, { props: { columns: [{ title: 'Name' }], rows: [{ Name: 'Ada' }] } }),
  )
}

export const saved = toast.update('save', { type: 'success', duration: 3000 })

// @ts-expect-error The package must expose real types, not any.
const invalid: Parameters<typeof Button>[1] = { label: 42 }
