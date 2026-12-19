export const instructions = '打开第二层抽屉，或在底部打开确认框。'
export const shortcuts = ['Tab：下一个控件', 'Shift + Tab：上一个控件', 'Esc：关闭当前层']

declare global {
  interface Window {
    /** Count each side independently, including failed attempts. */
    overlayCalls: Record<string, number>
  }
}
window.overlayCalls = {}

export async function simulate(action: string) {
  const calls = (window.overlayCalls[action] = (window.overlayCalls[action] ?? 0) + 1)
  await new Promise((resolve) => setTimeout(resolve, 800))
  if (action.endsWith(':retry') && calls === 1) throw new Error('操作失败，请重试。')
}
