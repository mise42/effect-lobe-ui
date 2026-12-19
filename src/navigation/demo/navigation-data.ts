// Content both sides draw, so the comparison differs only in the components.
export const albumTabs = [
  { key: 'info', label: '相册简介', panel: '沿着海岸线，记录日出与潮汐。' },
  { key: 'photos', label: '全部照片', panel: '共有 24 张照片。' },
  { key: 'videos', label: '视频', panel: '暂无视频。', disabled: true },
  { key: 'favorites', label: '我的收藏', panel: '已收藏 3 张照片。' },
]
export const manyTabs = ['全部', '山川', '湖泊', '森林', '海岸', '城市', '星空'].map((label, i) => ({
  key: `t${i}`,
  label,
}))
export const crumbs = { home: '首页', list: '我的相册', current: '海边日出' }
export const longCrumbs = ['首页', '我的相册', '夏日旅行回忆', '海边日出', '灯塔下的第一缕阳光']
export const compactSteps = '(max-width: 480px)'
export const upload = [
  { title: '选择', description: '已选择 24 张照片', time: '09:14' },
  { title: '上传照片', description: '已上传全部照片', time: '09:15' },
  { title: '生成预览', description: '正在生成缩略图' },
  { title: '完成' },
]
export const progress = upload.map(({ title }) => ({ title }))
export const failedUpload = [
  { title: '选择', description: '24 张照片' },
  { title: '上传高清原始照片', description: '网络中断', status: 'error' as const },
  { title: '完成' },
]
export const guide = [
  { title: '新建相册', description: '为相册取个名字' },
  { title: '添加照片' },
  { title: '分享' },
]
