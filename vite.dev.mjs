import { stat } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { normalizePath } from 'vite'
import base from './vite.config.mjs'
import { groups } from './components.mjs'

const entry = groups.map(({ dir, values }) => `export { ${values.join(', ')} } from '/${dir}/index.ts'`)
const sheets = [
  ...['theme', 'global', 'style'].map((name) => `@lobehub/ui/${name}.css`),
  ...groups.filter((g) => g.style).map((g) => `/${g.dir}/style.css`),
]
const styles = new Map(
  groups
    .filter((g) => g.stylex)
    .map(({ dir, id }) => [`../../lib/styles/${id}`, normalizePath(resolve(dir, 'stylex.mjs'))]),
)
const recipes = new Set(styles.values())
const source = normalizePath(resolve('src')) + '/'
const groupFiles = new Set(['index.ts', 'demo.html', 'style.css', 'stylex.mjs', 'test.mjs'])
const boundaries = new Set()
let restartTimer

export default {
  ...base,
  server: {
    // Keep the browser's URL on restart.
    strictPort: true,
    // Wait for the last write instead of dropping changes during the watcher's throttle window.
    watch: { awaitWriteFinish: { stabilityThreshold: 60, pollInterval: 10 } },
  },
  resolve: { dedupe: ['effect'] },
  optimizeDeps: {
    exclude: ['effect-lobe-ui'],
    include: [
      'effect',
      'effect/ui',
      'effect/ui/html',
      'effect/ui/kit',
      'effect-table',
      'effect-table/effect-ui',
    ],
  },
  plugins: [
    ...base.plugins,
    {
      name: 'source-demos',
      apply: 'serve',
      enforce: 'pre',
      hotUpdate({ file, type, server }) {
        if (this.environment.name !== 'client' || !file.startsWith(source)) return
        const parts = file.slice(source.length).split('/')
        if (parts.length !== 2) return
        const name = parts[1]
        const structural = type !== 'update' && (groupFiles.has(name) || name.endsWith('.test.mjs'))
        if (!structural && name !== 'component.json') return
        // The page list, named exports and styles are one config-time snapshot.
        clearTimeout(restartTimer)
        restartTimer = setTimeout(() => server.restart(), 250)
        return []
      },
      closeServer() {
        clearTimeout(restartTimer)
      },
      transform(code, id) {
        if (!id.startsWith(source) || !id.includes('/demo/')) return
        if (code.includes('import.meta.hot.accept(')) boundaries.add(id)
        else boundaries.delete(id)
      },
      resolveId(id, importer) {
        if (id === 'effect-lobe-ui') {
          // Keep unadapted pages from forcing a full reload on every connected client.
          if (importer?.startsWith(source) && !boundaries.has(importer)) return '\0demo-reload'
          return source + 'index.ts'
        }
        if (id === '../lib/entry') return '\0demo-entry'
        if (id === 'effect-lobe-ui/style.css') return '\0demo-sheets'
        return styles.get(id)
      },
      async load(id) {
        if (id === '\0demo-entry') return entry.join('\n')
        if (id === '\0demo-reload')
          return `
        export * from '/src/index.ts'
        if (import.meta.hot) import.meta.hot.accept(() => location.reload())
      `
        if (id === '\0demo-sheets') return sheets.map((file) => `import '${file}'`).join('\n')
        if (recipes.has(id)) {
          const { mtimeNs } = await stat(id, { bigint: true })
          const { default: classes } = await import(`${pathToFileURL(id)}?rev=${mtimeNs}`)
          return `export const classes = ${JSON.stringify(classes)}`
        }
      },
    },
  ],
}
