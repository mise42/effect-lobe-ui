export function sample(id: string) {
  const treeData = [
    {
      key: 'a',
      title: 'Documents',
      children: [
        { key: 'notes', title: 'Notes' },
        { key: 'locked', title: 'Locked', disabled: true },
        { key: 'group', title: 'Drafts', selectable: false, children: [{ key: 'one', title: 'Outline' }] },
        { key: 'two', title: 'Summary' },
      ],
    },
    { key: 'b', title: 'Archive', disabled: true, children: [{ key: 'past', title: 'Previous' }] },
    { key: 'end', title: 'Index', checkable: false },
  ]
  if (id === 'multiple')
    return {
      treeData,
      multiple: true,
      blockNode: true,
      showLine: true,
      showIcon: true,
      vimKeys: true,
      defaultExpandedKeys: ['a'],
      defaultSelectedKeys: ['notes'],
    }
  if (id === 'checks')
    return { treeData, checkable: true, defaultExpandAll: true, defaultCheckedKeys: ['notes'] }
  return { treeData, disabled: true }
}
