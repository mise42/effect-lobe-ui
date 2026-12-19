export const params = new URLSearchParams(location.search)
const locked = params.has('locked')
const inline = params.has('inline')
export const panel = {
  title: '浮动面板',
  width: 360,
  mask: locked || params.has('mask'),
  modal: locked || params.has('mask'),
  keyboard: !locked,
  maskClosable: !locked,
}
export const sheet = {
  title: '底部面板',
  minHeight: 120,
  snapPoints: inline ? [] : [0.75, 120],
  mode: inline ? ('inline' as const) : ('overlay' as const),
  variant: inline ? ('embedded' as const) : ('elevated' as const),
  dismissible: !locked,
}
