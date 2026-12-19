import { Effect, Fiber, Layer } from 'effect'
import { BrowserHost } from 'effect/ui/html'
import {
  ButtonDemo,
  InputDemo,
  SelectDemo,
  DropdownMenuDemo,
  DatePickerDemo,
  ModalDemo,
  TableDemo,
  FormDemo,
} from './samples'

const slot = (name: string) => document.querySelector(`#${name} .effect`)!
const app = Layer.mergeAll(
  BrowserHost.mount(ButtonDemo, {}, slot('Button')),
  BrowserHost.mount(InputDemo, {}, slot('Input')),
  BrowserHost.mount(SelectDemo, {}, slot('Select')),
  BrowserHost.mount(DatePickerDemo, {}, slot('DatePicker')),
  BrowserHost.mount(ModalDemo, {}, slot('Modal')),
  BrowserHost.mount(DropdownMenuDemo, {}, slot('DropdownMenu')),
  BrowserHost.mount(FormDemo, {}, slot('Form')),
  BrowserHost.mount(TableDemo, {}, slot('Table')),
)
const fiber = Effect.runFork(Layer.launch(app))
if (import.meta.hot) {
  import.meta.hot.accept()
  import.meta.hot.dispose(() => Effect.runPromise(Fiber.interrupt(fiber)))
}
