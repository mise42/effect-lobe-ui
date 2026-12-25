import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import ts from 'typescript'
import { groups, values as publicValues } from '../components.mjs'

const read = (file) => readFileSync(file, 'utf8')
const dir = 'node_modules/@lobehub/ui'
const upstream = JSON.parse(read(join(dir, 'package.json')))
assert.equal(upstream.version, '6.31.0')
assert.equal(JSON.parse(read('package.json')).devDependencies['@lobehub/ui'], upstream.version)
const entries = Object.entries(upstream.exports).filter(
  ([path, entry]) => !path.includes('*') && entry.import?.endsWith('.mjs'),
)
const digest = createHash('sha256').update(JSON.stringify(upstream.exports))
const native = 'src/index.ts'
const program = ts.createProgram([native, ...entries.map(([, e]) => join(dir, e.types))], {
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  types: [],
})
const checker = program.getTypeChecker()

// Resolve aliases before testing Value: some type aliases are exported without `type`.
function values(file) {
  const source = program.getSourceFile(file)
  const result = new Map()
  for (const symbol of checker.getExportsOfModule(checker.getSymbolAtLocation(source))) {
    if (
      symbol.declarations?.some(
        (d) => ts.isExportSpecifier(d) && (d.isTypeOnly || d.parent.parent.isTypeOnly),
      )
    )
      continue
    const target = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol
    if (target.flags & ts.SymbolFlags.Value) result.set(symbol.name, target)
  }
  return result
}

function runtimeNames(file) {
  const source = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest)
  const names = []
  for (const node of source.statements) {
    if (ts.isExportDeclaration(node)) {
      assert.ok(node.exportClause && ts.isNamedExports(node.exportClause), `需复核 ${file} 的转导出`)
      for (const specifier of node.exportClause.elements) names.push(specifier.name.text)
    } else {
      assert.ok(
        !ts.isExportAssignment(node) && !node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword),
        `需复核 ${file} 的导出形式`,
      )
    }
  }
  return names.sort()
}

// Non-component runtime values need separate review; a new group cannot opt itself out of coverage.
const helpers = new Set(['RangeValue', 'toast', 'Confirm', 'ConfirmAction', 'ConfirmActionError'])
// Ported from the LobeChat app (lobehub/lobe-chat), which Lobe UI does not export; listed apart.
const fromApp = new Set(['Thinking', 'ToolCall'])
for (const name of fromApp) assert.ok(groups.some((g) => g.values.includes(name)), `复核应用组件 ${name}`)
const adapted = new Set()
for (const { values, upstream } of groups) {
  for (const name of values) {
    if (helpers.has(name) || fromApp.has(name)) continue
    const id = upstream[name] ?? name
    assert(!adapted.has(id), `重复适配 ${id}`)
    adapted.add(id)
  }
}
const aliases = new Map([
  ['FlexBasic', 'Flexbox'],
  ['LobeUIProvider', 'I18nProvider'],
  ['i18n/I18nProvider', 'I18nProvider'],
  ['form/default', 'form/Form'],
  ['pro-table/default', 'pro-table/ProTable'],
])
const exclusions = new Map(
  [
    ['React Context', 'ModalContext MotionComponent'],
    ['已实例化的 JSX 元素', 'PopoverArrowIcon'],
    [
      '常量、枚举和主题',
      `AGENT_AVATAR_COLORS AGENT_AVATAR_SHAPES AGENT_AVATAR_STATES CLASSNAMES
    HTML_PREVIEW_DEFAULT_HEIGHT HTML_PREVIEW_DEFAULT_SANDBOX HTML_PREVIEW_RESIZE_MESSAGE
    KeyMapEnum LOBE_THEME_APP_ID LobeHighlightsTheme ShikiLobeTheme
    awesome/DEFAULT_SKILL_AGENTS awesome/LANDING_GRADIENT_VAR awesome/LANDING_PALETTE_DARK awesome/LANDING_PALETTE_LIGHT
    chat/ChatErrorType chat/LanguageModel pro-table/DEFAULT_PRO_TABLE_LOCALE pro-table/PRO_TABLE_LOCALES
    pro-table/PRO_TABLE_LOCALE_EN_US pro-table/PRO_TABLE_LOCALE_ZH_CN`,
    ],
  ].flatMap(([reason, names]) => names.split(/\s+/).map((name) => [name, reason])),
)

const symbols = new Map()
const reports = []
const componentIds = new Set()
const code = (name) => '`' + name + '`'
const list = (names) => names.map(code).join('、')
for (const [path, entry] of entries) {
  const js = join(dir, entry.import)
  const types = join(dir, entry.types)
  digest.update(read(js)).update(read(types))
  const names = runtimeNames(js)
  const declared = values(types)
  assert.deepEqual(names, [...declared.keys()].sort(), `${path}: 运行时与声明值导出不一致`)
  const components = []
  const other = new Map()
  for (const name of names) {
    const id = path === '.' ? name : `${path.slice(2)}/${name}`
    const symbol = declared.get(name)
    symbols.set(id, symbol)
    let reason = exclusions.get(id)
    if (aliases.has(id)) reason = `同一组件：${code(aliases.get(id))}`
    else if (path === './eslint') reason = 'ESLint 配置和规则'
    else if (/^use[A-Z]/.test(name)) reason = 'Hooks'
    else if (/^[a-z]/.test(name)) reason = '函数、样式和数据'
    if (reason) {
      if (!other.has(reason)) other.set(reason, [])
      other.get(reason).push(name)
      continue
    }
    const type = checker.getTypeOfSymbolAtLocation(symbol, program.getSourceFile(types))
    assert.ok(type.getCallSignatures().length || type.getConstructSignatures().length, `请人工分类 ${id}`)
    assert.ok(!componentIds.has(symbol), `请核对别名 ${id}`)
    componentIds.add(symbol)
    components.push(id)
  }
  const done = components.filter((id) => adapted.has(id)).length
  const rows = components.map((id) => {
    const pending = id === 'dashboard/PageTabs' || id === 'dashboard/Surface'
    const status = adapted.has(id) ? '已适配子集' : pending ? '待独立移植' : '未实现'
    return `| ${code(id.split('/').at(-1))} | ${status} |`
  })
  reports.push({
    path,
    done,
    count: components.length,
    total: names.length,
    body: [
      `### ${code('@lobehub/ui' + path.slice(1))}`,
      `${names.length} 个值导出，${rows.length ? `${done}/${components.length} 个组件已适配子集` : '无新增组件'}。`,
      ...(rows.length ? [['| 组件 | 原生状态 |', '| --- | --- |', ...rows].join('\n')] : []),
      [...other].map(([reason, group]) => `- 不另计（${reason}）：${list(group)}`).join('\n'),
    ]
      .filter(Boolean)
      .join('\n\n'),
  })
}
for (const [id, target] of aliases) {
  assert.ok(symbols.has(id) && symbols.get(id) === symbols.get(target), `复核别名 ${id}`)
}
for (const id of exclusions.keys()) assert.ok(symbols.has(id), `复核排除项 ${id}`)
for (const id of adapted) assert.ok(componentIds.has(symbols.get(id)) && !aliases.has(id), `复核适配项 ${id}`)

const [root, ...subpaths] = reports
assert.equal(root.path, '.')
const icons = reports.find((r) => r.path === './icons')
const extras = subpaths.reduce((n, r) => n + r.count, 0) - icons.count
const output = `# @lobehub/ui ${upstream.version} 组件覆盖清单

根入口 **${root.done}/${root.count}** 已适配子集，**${root.count - root.done}** 未实现。${root.total} 个运行时导出中，扣除 ${root.total - root.count - 2} 个非组件和两个组件别名。具名子路径独有组件 **${adapted.size - root.done - icons.done}/${extras}**，另有 **${icons.count}** 个 icons 图标导出，均不进根分母。

- 单位是入口公开的组件值，不是目录、页面、功能或 Props 数。按运行时与类型声明共同确认，包含独立导出的子原语、Provider、Host、边界及无可见 UI 的组件；不另拆静态属性。例如 DatePicker.RangePicker 以独立导出的 DateRangePicker 计一次，Dayjs 版本另计。组件内部用了某原语不代表原生入口也提供它。
- 同一绑定只计一次：FlexBasic 归 Flexbox，LobeUIProvider 归 I18nProvider。子路径复用同一组件也不重计。不同实现即使同名仍分别列出，如根和 form 的 Form、根和 dashboard 的 Breadcrumb、chat 和 mobile 的 ChatHeader。PageHeader 由 @lobehub/ui/dashboard 公开，并非根 Header。
- 已适配子集仅指原生入口提供相应组件的部分行为，不代表全量 API 或状态兼容；未实现指未独立提供该上游组件。业务组合、演示、辅助类型不作分子。根 Icon 是通用控件；icons 资源逐项单列。
- 子路径按 package.json exports 中固定的 .mjs 入口枚举。CSS、StyleX 常量、i18n 资源通配符和 ./es/* 深层模块映射不作额外组件入口；后者也能访问内部文件，本表不是所有可深导入文件的清单。

- 另有 ${list([...fromApp])} 移植自 LobeChat 应用（lobehub/lobe-chat），Lobe UI 没有对应导出，不计入分子分母。
- 根 Image 仅适配图片预览，原生名 ImagePreview。Confirm 对应 confirmModal 函数，toast 是消息构造器，均不另算组件。应用示例不计入覆盖。

## 根入口

${root.body}

## 具名子路径（不并入根入口）

${subpaths.map((r) => r.body).join('\n\n')}

## 复验和更新

运行 ${code('pnpm install --frozen-lockfile')} 后用 ${code('pnpm run build:lib')} 生成清单。脚本比对声明值与运行时导出、组件别名和适配项；不验证交互行为。exports 映射及上述固定入口 .mjs / .d.mts 内容的 SHA-256：${code(digest.digest('hex'))}。

升级时调整版本锁和脚本断言，逐项检查导出变化（特别是大小写分类、常量、上下文、别名和新增入口），同步排除项及口径，再运行 ${code('npm run build:lib')}。不要手改生成表。
`
assert.deepEqual([...values(native).keys()].sort(), publicValues)
writeFileSync('lib/COVERAGE.md', output)
console.log(
  `根入口 ${root.done}/${root.count}；子路径 ${adapted.size - root.done - icons.done}/${extras}；图标 ${icons.count}`,
)
