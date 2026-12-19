import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { groups } from './components.mjs'

await rm('lib/styles', { recursive: true, force: true })
await mkdir('lib/styles', { recursive: true })
const entry = []
const docs = ['# 组件索引', '', '| 组件组 | 公开值 | 类型 | 演示 |', '| --- | --- | --- | --- |']
const sheets = ['theme', 'global', 'style'].map((name) => new URL(import.meta.resolve(`@lobehub/ui/${name}.css`)))
for (const { id, dir, title, values, types, demo, style, stylex, docs: hasDocs } of groups) {
  const names = [...values, ...types.map((name) => `type ${name}`)]
  entry.push(`export { ${names.join(', ')} } from '../${dir}/index'`)
  const link = `../${dir}/${hasDocs ? 'README.md' : 'index.ts'}`
  docs.push(`| [${title}](${link}) | ${values.join(', ')} | ${types.join(', ')} | [对照](../${demo ?? 'index.html'}) |`)
  if (style) sheets.push(`${dir}/style.css`)
  if (stylex) {
    const { default: classes } = await import(`./${dir}/stylex.mjs`)
    await writeFile(`lib/styles/${id}.ts`, `export const classes = ${JSON.stringify(classes, null, 2)} as const\n`)
  }
}
await writeFile('lib/entry.ts', entry.join('\n') + '\n')
await writeFile('lib/COMPONENTS.md', docs.join('\n') + '\n')
const css = await Promise.all(sheets.map((file) => readFile(file, 'utf8')))
await writeFile('lib/style.css', '/*! LobeHub © 2023 MIT; see LICENSE.lobe-ui */\n' + css.join('\n'))
