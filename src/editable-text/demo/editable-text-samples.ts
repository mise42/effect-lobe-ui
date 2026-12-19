import { Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { Button, EditableText } from 'effect-lobe-ui'

const BasicMessage = UiSchema.TaggedEnum({
  Committed: { value: Schema.String },
  EditingChanged: { editing: Schema.Boolean },
})

export const BasicDemo = Html.component({
  name: 'EditableTextBasicDemo',
  model: Schema.Struct({
    value: Schema.String,
    commits: Schema.Number,
    editing: Schema.Boolean,
  }),
  message: BasicMessage,
}).make({
  init: () => ({ value: '项目文档标题', commits: 0, editing: false }),
  update: {
    Committed: ($, { value }) => $.evolve({ value, commits: $.model.commits + 1 }),
    EditingChanged: ($, { editing }) => $.evolve({ editing }),
  },
  view: (h, m) =>
    h.div.class('demo-stack').children(
      EditableText(h, {
        props: {
          value: m.value,
          placeholder: '输入标题',
          label: '文档标题',
        },
        onEmit: {
          Changed: ({ value }) => BasicMessage.Committed({ value }),
          ValueChanging: () => undefined,
          EditingChanged: ({ editing }) => BasicMessage.EditingChanged({ editing }),
        },
      }),
      h.output
        .class('demo-status')
        .children(`当前值：${m.value} · 提交 ${m.commits} 次 · 编辑态：${m.editing ? '开' : '关'}`),
    ),
})

const VariantsMessage = UiSchema.TaggedEnum({
  WorkspaceChanged: { value: Schema.String },
  BioChanged: { value: Schema.String },
})

export const VariantsDemo = Html.component({
  name: 'EditableTextVariantsDemo',
  model: Schema.Struct({
    workspace: Schema.String,
    bio: Schema.String,
  }),
  message: VariantsMessage,
}).make({
  init: () => ({ workspace: '工作区名称', bio: '团队简介' }),
  update: {
    WorkspaceChanged: ($, { value }) => $.evolve({ workspace: value }),
    BioChanged: ($, { value }) => $.evolve({ bio: value }),
  },
  view: (h, m) =>
    h.div.class('demo-stack').children(
      EditableText(h, {
        key: 'outlined',
        props: {
          value: m.workspace,
          variant: 'outlined',
          size: 'middle',
          placeholder: '输入工作区名称',
          label: '工作区名称',
        },
        onEmit: {
          Changed: ({ value }) => VariantsMessage.WorkspaceChanged({ value }),
          ValueChanging: () => undefined,
          EditingChanged: () => undefined,
        },
      }),
      EditableText(h, {
        key: 'filled',
        props: {
          value: m.bio,
          variant: 'filled',
          size: 'large',
          placeholder: '输入团队简介',
          label: '团队简介',
        },
        onEmit: {
          Changed: ({ value }) => VariantsMessage.BioChanged({ value }),
          ValueChanging: () => undefined,
          EditingChanged: () => undefined,
        },
      }),
    ),
})

const ControlledMessage = UiSchema.TaggedEnum({
  Toggle: {},
  Committed: { value: Schema.String },
  EditingChanged: { editing: Schema.Boolean },
})

export const ControlledDemo = Html.component({
  name: 'EditableTextControlledDemo',
  model: Schema.Struct({
    value: Schema.String,
    commits: Schema.Number,
    editing: Schema.Boolean,
  }),
  message: ControlledMessage,
}).make({
  init: () => ({ value: '受控标题', commits: 0, editing: false }),
  update: {
    Toggle: ($) => $.evolve({ editing: !$.model.editing }),
    Committed: ($, { value }) => $.evolve({ value, commits: $.model.commits + 1 }),
    EditingChanged: ($, { editing }) => $.evolve({ editing }),
  },
  view: (h, m) =>
    h.div.class('demo-stack').children(
      h.div.class('demo-row').children(
        Button(h, {
          label: m.editing ? '退出编辑' : '外部开启编辑',
          onPress: ControlledMessage.Toggle(),
        }),
      ),
      EditableText(h, {
        props: {
          value: m.value,
          editing: m.editing,
          showEditIcon: false,
          placeholder: '输入受控标题',
          label: '受控标题',
        },
        onEmit: {
          Changed: ({ value }) => ControlledMessage.Committed({ value }),
          ValueChanging: () => undefined,
          EditingChanged: ({ editing }) => ControlledMessage.EditingChanged({ editing }),
        },
      }),
      h.output
        .class('demo-status')
        .children(`当前值：${m.value} · 提交 ${m.commits} 次 · 编辑态：${m.editing ? '开' : '关'}`),
    ),
})
