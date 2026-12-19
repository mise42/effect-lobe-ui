import { Effect, Schema } from 'effect'
import { Command, Component, UiSchema } from 'effect/ui'
import { Html, BrowserHost } from 'effect/ui/html'
import { AuthLayout, ToggleGroup, Icon, ConsoleShell, ConsoleNav, ConsoleBrand } from 'effect-lobe-ui'
import { launch } from '../../../demo/launch'
import { auth, loading, initial, library, other, home, intro, theme } from './sample'

const mode = Schema.Literals(['auto', 'light', 'dark'])
const applyTheme = Command.make('ConsoleDemo.Theme', { args: { value: mode } }, ({ value }) =>
  Effect.sync(() => {
    theme(value)
    return Component.noop
  }),
)
const Msg = UiSchema.TaggedEnum({
  Navigate: { href: Schema.String },
  Theme: { value: mode },
  Rail: { collapsed: Schema.Boolean },
})
const Demo = Html.component({
  name: 'ConsoleDemo',
  model: Schema.Struct({ pathname: Schema.String, value: mode, collapsed: Schema.Boolean }),
  message: Msg,
}).make({
  init: () => ({ pathname: initial, value: 'auto', collapsed: false }),
  update: {
    Rail: ($, { collapsed }) => $.evolve({ collapsed }),
    Navigate: ($, { href }) => $.evolve({ pathname: href }),
    Theme: ($, { value }) => $.evolve({ value }).run(applyTheme.make({ value })),
  },
  view: (h, { pathname, value, collapsed }) => {
    const icon = (d: string) => Icon(h, { icon: [['path', { d }]], size: 14 })
    const tools = ToggleGroup(h, {
      value,
      size: 'small',
      ariaLabel: 'Theme',
      className: 'lobe-auth-theme-switch',
      classNames: { item: 'lobe-auth-theme-switch-item' },
      options: [
        { value: 'dark', title: 'Dark', icon: icon('M20.9 12.9A9 9 0 1 1 11.1 3a7 7 0 0 0 9.8 9.9Z') },
        { value: 'auto', title: 'System', icon: icon('M2 3h20v14H2ZM12 17v4M8 21h8') },
        {
          value: 'light',
          title: 'Light',
          icon: icon(
            'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
          ),
        },
      ],
      onChange: (next) => Msg.Theme({ value: Schema.decodeUnknownSync(mode)(next) }),
    })
    const field = h.input.attrs({ 'aria-label': 'Display name', placeholder: 'Display name' })
    if (auth)
      return AuthLayout(h, {
        ...intro,
        tools,
        background: 'grid',
        variant: 'elevated',
        aside: h.div.class('art').children('Make it yours.'),
        children: field,
      })
    return ConsoleShell(h, {
      collapsed,
      onCollapsedChange: (next) => Msg.Rail({ collapsed: next }),
      loading,
      tools,
      breadcrumb: pathname,
      footer: (rail) => (rail ? '◉' : '◉  Profile'),
      brand: ConsoleBrand(h, {
        logo: '◈',
        title: 'Studio',
        renderLink: ({ element, href, children }) =>
          element.on('click', Msg.Navigate({ href }), { preventDefault: true }).children(children),
      }),
      navigation: (collapsed) =>
        ConsoleNav(h, {
          collapsed,
          pathname,
          defaultExpanded: 'active',
          onNavigate: (href) => Msg.Navigate({ href }),
          items: [{ ...home, icon: [['path', { d: 'M3 10 12 3l9 7v11H3ZM9 21v-8h6v8' }]] }],
          groups: [{ ...library, icon: [['path', { d: 'M4 4v16M8 4v16M12 4v16M16 4l4 16' }]] }, other],
        }),
      children: [h.h2.children('Workspace'), field],
    })
  },
})
export function mount() {
  const root = document.querySelector('#effect')!
  launch(import.meta.hot, [BrowserHost.mount(Demo, {}, root)])
  if (import.meta.hot) import.meta.hot.accept((next) => next?.mount())
}
