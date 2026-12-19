export const cities = [
  '北京',
  { value: '南京', disabled: true },
  { value: '东京', label: '东京 · Tokyo' },
  '上海',
]
export const search = { options: cities, placeholder: '城市', allowClear: true, emptyText: '无匹配城市' }
export const states = [
  { defaultValue: '北', size: 'large', allowClear: true, prefix: '从', suffix: '出发', options: cities },
  { value: '只读', readOnly: true, variant: 'filled' },
  { value: '禁用', disabled: true, size: 'small' },
] as const
