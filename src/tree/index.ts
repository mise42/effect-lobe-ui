// Adapted from Lobe UI 6.31 Tree (MIT, see LICENSE.lobe-ui).
import { Schema } from 'effect'
import { Command, UiSchema } from 'effect/ui'
import { Html, HtmlCommand } from 'effect/ui/html'
import { ListNavigation } from 'effect/ui/kit'
import { classes as c } from '../../lib/styles/tree'
import { Icon } from '../actions/index'
import { Checkbox } from '../checks/index'

const flag = Schema.optional(Schema.Boolean)
const Keys = Schema.Array(Schema.String)
const Node = Schema.Struct({
  key: Schema.String,
  title: Schema.String,
  disabled: flag,
  selectable: flag,
  checkable: flag,
  isLeaf: flag,
  children: Schema.optional(Schema.Array(Schema.suspend((): Schema.Codec<TreeDataNode> => Node))),
})
export interface TreeDataNode extends Schema.Schema.Type<typeof Node> {}
const Props = Schema.Struct({
  treeData: Schema.Array(Node),
  disabled: flag,
  multiple: flag,
  blockNode: flag,
  vimKeys: flag,
  checkable: flag,
  checkStrictly: flag,
  showIcon: flag,
  showLine: flag,
  defaultExpandAll: flag,
  expandedKeys: Schema.optional(Keys),
  defaultExpandedKeys: Schema.optional(Keys),
  selectedKeys: Schema.optional(Keys),
  defaultSelectedKeys: Schema.optional(Keys),
  checkedKeys: Schema.optional(Keys),
  defaultCheckedKeys: Schema.optional(Keys),
  indent: Schema.optional(Schema.Number),
  size: Schema.optional(Schema.Literals(['small', 'middle', 'large'])),
  className: Schema.optional(Schema.String),
  style: Schema.optional(Schema.String),
})
export type TreeProps = typeof Props.Type
const Model = Schema.Struct({
  expanded: Keys,
  selected: Keys,
  checked: Keys,
  active: Schema.NullOr(Schema.String),
  anchor: Schema.NullOr(Schema.String),
})
const key = Schema.String
const Msg = UiSchema.TaggedEnum({
  Focus: { key },
  Move: { key },
  Expand: { key, siblings: Schema.Boolean },
  Select: { key, range: Schema.Boolean, toggle: Schema.Boolean },
  Check: { key },
})
const Events = UiSchema.TaggedEnum({
  Expanded: { keys: Keys, node: Node, expanded: Schema.Boolean },
  Selected: { keys: Keys, node: Node, selected: Schema.Boolean },
  Checked: { keys: Keys, node: Node, checked: Schema.Boolean },
})
const Row = Html.ref('TreeRow', 'div')
type Entry = { node: TreeDataNode; parent: string | null; trail: boolean[]; last: boolean; branch: boolean }
function flatten(data: readonly TreeDataNode[], expanded?: Set<string>) {
  const rows: Entry[] = []
  function visit(nodes: readonly TreeDataNode[], parent: string | null, trail: boolean[]) {
    nodes.forEach((node, i) => {
      const last = i === nodes.length - 1
      const branch = !node.isLeaf && !!node.children?.length
      rows.push({ node, parent, trail, last, branch })
      if (node.children && (!expanded || (branch && expanded.has(node.key))))
        visit(node.children, node.key, [...trail, !last])
    })
  }
  visit(data, null, [])
  return rows
}

const checkable = (node: TreeDataNode) => !node.disabled && node.checkable !== false
function checks(props: TreeProps, keys: readonly string[]) {
  const checked = new Set(keys),
    mixed = new Set<string>()
  function down(node: TreeDataNode, inherited: boolean) {
    const on = (inherited || checked.has(node.key)) && checkable(node)
    if (on) checked.add(node.key)
    node.children?.forEach((child) => down(child, on))
  }
  function up(node: TreeDataNode): boolean {
    const children = node.children?.filter(checkable) ?? []
    if (!children.length) return checked.has(node.key)
    const states = children.map(up)
    if (states.every(Boolean)) checked.add(node.key)
    else {
      checked.delete(node.key)
      if (states.some(Boolean) || children.some((child) => mixed.has(child.key))) mixed.add(node.key)
    }
    return checked.has(node.key)
  }
  if (!props.checkStrictly) {
    props.treeData.forEach((node) => down(node, false))
    props.treeData.forEach(up)
  }
  return { checked, mixed }
}
function visible(props: TreeProps, model: typeof Model.Type) {
  return flatten(props.treeData, new Set(props.expandedKeys ?? model.expanded))
}
function guide({ trail, last }: Entry, indent: number, height: number) {
  const x = (trail.length - 1) * indent + 11.5,
    y = height / 2
  const lines = trail.map((more, i) => (more && i ? `M${i * indent + 11.5} 0V${height}` : '')).join('')
  return `${lines}M${x} 0V${last ? y - 6 : height}M${x} ${y - 6}A6 6 0 0 0 ${x + 6} ${y}H${x + indent - 2}`
}

export const Tree = Html.component({
  name: 'Tree',
  props: Props,
  model: Model,
  message: Msg,
  events: Events,
}).make({
  init: ({ props }) => ({
    expanded: props.defaultExpandAll
      ? flatten(props.treeData).map((r) => r.node.key)
      : (props.defaultExpandedKeys ?? []),
    selected: props.defaultSelectedKeys ?? [],
    checked: props.defaultCheckedKeys ?? [],
    active: null,
    anchor: null,
  }),
  update: {
    Focus: ($, { key }) => $.evolve({ active: key }),
    Move: ($, { key }) =>
      $.evolve({ active: key }).run(HtmlCommand.Focus.make({ ref: Row.at(key) }).pipe(Command.asNoop)),
    Expand: ($, { key, siblings }) => {
      const rows = visible($.props, $.model)
      const row = rows.find((r) => r.node.key === key)
      if (!row || (!siblings && !row.branch)) return $.model
      const current = $.props.expandedKeys ?? $.model.expanded
      const expanded = siblings || !current.includes(key)
      const add = siblings
        ? rows
            .filter((r) => r.parent === row.parent && r.branch && !current.includes(r.node.key))
            .map((r) => r.node.key)
        : [key]
      if (!add.length) return $.model
      const keys = expanded ? [...current, ...add] : current.filter((k) => k !== key)
      return $.evolve({ expanded: keys }).emit(Events.Expanded({ keys, node: row.node, expanded }))
    },
    Select: ($, { key, range, toggle }) => {
      const rows = visible($.props, $.model)
      const at = rows.findIndex((r) => r.node.key === key)
      const node = rows[at]?.node
      const allowed = (n: TreeDataNode) => !n.disabled && n.selectable !== false
      if (!node || $.props.disabled || !allowed(node)) return $.model
      const current = $.props.selectedKeys ?? $.model.selected
      const start = rows.findIndex((r) => r.node.key === $.model.anchor)
      let keys = [key],
        anchor = key
      if ($.props.multiple && range && start >= 0) {
        anchor = rows[start].node.key
        keys = rows
          .slice(Math.min(start, at), Math.max(start, at) + 1)
          .filter((r) => allowed(r.node))
          .map((r) => r.node.key)
      } else if ($.props.multiple && toggle)
        keys = current.includes(key) ? current.filter((k) => k !== key) : [...current, key]
      return $.evolve({ selected: keys, active: key, anchor }).emit(
        Events.Selected({ keys, node, selected: keys.includes(key) }),
      )
    },
    Check: ($, { key }) => {
      const rows = visible($.props, $.model)
      const row = rows.find((r) => r.node.key === key)
      if (!row || $.props.disabled || !checkable(row.node)) return $.model
      const base = checks($.props, $.props.checkedKeys ?? $.model.checked).checked
      const checked = !base.has(key)
      for (const { node } of $.props.checkStrictly ? [row] : flatten([row.node])) {
        if (checkable(node)) checked ? base.add(node.key) : base.delete(node.key)
      }
      if (!checked && !$.props.checkStrictly) {
        const parents = new Map(rows.map((r) => [r.node.key, r.parent]))
        for (let p = row.parent; p != null; p = parents.get(p) ?? null) base.delete(p)
      }
      const keys = [...checks($.props, [...base]).checked]
      return $.evolve({ checked: keys, active: key }).emit(Events.Checked({ keys, node: row.node, checked }))
    },
  },
  view: (h, model) => {
    const p = h.props,
      rows = visible(p, model)
    const selected = new Set(p.selectedKeys ?? model.selected),
      expanded = new Set(p.expandedKeys ?? model.expanded)
    const { checked, mixed } = checks(p, p.checkedKeys ?? model.checked)
    const shown = new Set(rows.map((r) => r.node.key))
    const active =
      model.active !== null && shown.has(model.active)
        ? model.active
        : ([...selected].find((k) => shown.has(k)) ?? rows[0]?.node.key)
    const height = { small: 24, middle: 32, large: 40 }[p.size ?? 'middle'],
      indent = p.indent ?? 20
    return h.div
      .class('lobe-tree', c.root, p.className)
      .attrs({ role: 'tree', style: p.style, 'aria-multiselectable': p.multiple ? 'true' : undefined })
      .children(
        rows.map((entry, at) => {
          const { node, trail, branch, parent } = entry,
            { key } = node
          const disabled = p.disabled || node.disabled,
            picked = selected.has(key),
            open = branch && expanded.has(key)
          const box = p.checkable && node.checkable !== false
          const select = (e: Html.PointerPayload | Html.KeyPayload) =>
            Msg.Select({ key, range: e.shift, toggle: e.ctrl || e.meta })
          const expand = Msg.Expand({ key, siblings: false })
          const look = p.blockNode
            ? disabled
              ? picked
                ? c.disabledSelected
                : c.disabled
              : picked
                ? c.selected
                : c.block
            : disabled
              ? c.inlineDisabled
              : c.inline
          const row = h.div
            .key(key)
            .ref(Row.at(key))
            .class('lobe-tree__node', look)
            .attrs({
              role: 'treeitem',
              'data-id': key,
              tabindex: active === key ? '0' : '-1',
              'aria-level': String(trail.length + 1),
              'aria-selected': `${picked}`,
              'aria-disabled': disabled ? 'true' : undefined,
              'aria-expanded': branch ? `${open}` : undefined,
              'aria-checked': box ? (mixed.has(key) ? 'mixed' : `${checked.has(key)}`) : undefined,
              style: `height:${height}px;padding-inline-start:${trail.length * indent}px`,
            })
            .on('focus', Msg.Focus({ key }))
            .on(
              'keydown',
              (e) => {
                if (e.ctrl || e.alt || e.meta || e.composing) return
                const k =
                  p.vimKeys && e.key === 'j' ? 'ArrowDown' : p.vimKeys && e.key === 'k' ? 'ArrowUp' : e.key
                const target = ListNavigation.target(k, { at, last: rows.length - 1, loop: 'wrap' })
                if (target !== undefined) return Msg.Move({ key: rows[target].node.key })
                switch (k) {
                  case 'ArrowLeft':
                    return open ? expand : parent !== null ? Msg.Move({ key: parent }) : undefined
                  case 'ArrowRight':
                    return open ? Msg.Move({ key: rows[at + 1].node.key }) : branch ? expand : undefined
                  case '*':
                    return Msg.Expand({ key, siblings: true })
                  case 'Enter':
                    return select(e)
                  case ' ':
                    return box ? Msg.Check({ key }) : select(e)
                }
              },
              { preventDefault: true },
            )
          const title = h.span.class(
            'lobe-tree__title',
            p.blockNode ? c.titleBlock : disabled ? c.titleDisabled : picked ? c.titleSelected : c.title,
          )
          return (p.blockNode ? row.on('click', select) : row).children(
            p.showLine &&
              trail.length > 0 &&
              h.svg
                .class('lobe-tree__guide', c.guide)
                .attrs({
                  'aria-hidden': 'true',
                  width: String(trail.length * indent),
                  height: String(height),
                })
                .children(h.path.class(c.guidePath).attr('d', guide(entry, indent, height))),
            h.button
              .class('lobe-tree-switcher', 'lobe-tree__switcher', branch ? c.switcher : c.leaf)
              .attrs({ type: 'button', tabindex: '-1', 'aria-hidden': 'true' })
              .on('click', expand)
              .children(Icon(h, { icon: [['path', { d: 'm9 18 6-6-6-6' }]], size: 14 })),
            box &&
              h.span
                .class('lobe-tree__checkbox', c.checkbox)
                .style({ display: 'flex' })
                .children(
                  Checkbox(h, {
                    key,
                    checked: checked.has(key),
                    indeterminate: mixed.has(key),
                    disabled,
                    ariaLabel: node.title,
                    onChange: () => Msg.Check({ key }),
                  }),
                ),
            p.showIcon &&
              h.span
                .class('lobe-tree__icon', c.icon)
                .children(
                  Icon(h, {
                    size: 16,
                    icon: [
                      [
                        'path',
                        {
                          d: branch
                            ? 'M3 7V5q0-2 2-2h5l3 3h6q2 0 2 2v10q0 2-2 2H5q-2 0-2-2Z'
                            : 'M14 2H6q-2 0-2 2v16q0 2 2 2h12q2 0 2-2V8Zm0 0v6h6',
                        },
                      ],
                    ],
                  }),
                ),
            (p.blockNode ? title : title.on('click', select)).children(node.title),
          )
        }),
      )
  },
})
