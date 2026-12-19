import { demos } from './components.mjs'

const pages = Object.fromEntries(demos.map(({ id, demo }) => [id, demo]))
const links = demos.map(({ demo, title }) => `<a href="${demo}">${title}</a>`).join('\n')
const inputs = [{ auto: true }, 'pnpm-lock.yaml', '!dist', '!dist/**', '!lib/COVERAGE.md']

export default {
  run: {
    tasks: {
      library: {
        command: 'node generate.mjs && node build.mjs && node tests/coverage.mjs && node tests/boundary.mjs',
        cache: { input: [...inputs, 'src/*/component.json'] },
      },
      types: {
        command: 'tsrs --noEmit',
        dependsOn: ['library'],
        cache: { input: inputs },
      },
      site: {
        command: 'vite build && cp LICENSE LICENSE.lobe-ui THIRD_PARTY_NOTICES.md dist/',
        dependsOn: ['types'],
        cache: { input: inputs, env: ['NODE_ENV', 'VITE_*'] },
      },
    },
  },
  build: {
    license: { fileName: 'BUNDLED_LICENSES.md' },
    rolldownOptions: {
      input: { index: 'index.html', ...pages },
      onwarn(warning, warn) {
        // The demo runs entirely in the browser, without a React server boundary.
        if (warning.code === 'MODULE_LEVEL_DIRECTIVE' && warning.message.includes('"use client"')) return
        warn(warning)
      },
    },
  },
  plugins: [{
    name: 'component-demos',
    transformIndexHtml: (html) => html.replace('<!-- component-demos -->', () => links),
  }],
}
