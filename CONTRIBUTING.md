# 贡献组件

每个组件组使用独立的 `src/<slug>/` 目录。先用 Node 26 执行 `pnpm install --frozen-lockfile && pnpm run build:lib`。在 `lib/COVERAGE.md` 找到锁定版的公开组件，在 `lib/COMPONENTS.md` 排除已有实现。核对上游运行时、声明和行为，业务规则、请求和页面组合留在应用，包括它们的演示和测试。

## 一个目录就是一次交付

以 `src/checks/` 为例。目录名使用小写英文、数字和连字符，以字母开头，保留 `index` 给首页。

```json
{
  "title": "选择控件",
  "exports": ["Checkbox", "CheckboxGroup", "RadioGroup", "Switch"],
  "types": ["CheckOption"]
}
```

- `component.json` 显式列出 `index.ts` 中要公开的值和类型。默认匹配上游根入口同名值；改名或子路径用 `upstream`，例如 `{ "PageHeader": "dashboard/PageHeader" }`。不要用 `export *` 暴露实现细节。未登记、重名、重复映射或上游不存在会阻止构建。
- `index.ts` 放原生实现，辅助代码留在文件内。`style.css` 只写本组规则。可选 `stylex.mjs` 在构建期默认导出可序列化的类名表，接法见 `src/controls/`。保留上游许可。
- `demo.html` 和 `demo/` 放通用对照，原生侧只从包入口及 `effect-lobe-ui/style.css` 导入，`?native` 不加载 React。`test.mjs` 或 `*.test.mjs` 从仓库根运行，使用独立端口。新增组提供专页和测试；既有 choices、date、display、form 由首页与共享场景覆盖。
- `README.md` 可写使用限制，索引缺省链接到实现。不要追加公共清单或提交 `lib/`、`dist/`。

构建先加载上游 theme、global、style，再按 `order` 升序、同序按目录名字典序合并。旧组保留原顺序，新组默认 1000，无需抢序号。

`pnpm run dev` 直接读取源码，不生成 `lib/`。CSS 原地更新；修改组件 TS 或 StyleX 时，已接入的演示会重挂原生示例并重置模型，其他演示整页刷新。修改 `component.json` 或增删组件入口、专页、样式、配方、测试文件时，开发服务器合并同批变更后自动重启，所有已连接页面刷新。端口固定，若已占用可用 `pnpm run dev --port 5174` 指定其他端口。类型检查和生产浏览器测试仍使用构建产物，先执行 `pnpm run build`。

新演示参照 `src/slider/demo/native.ts`：将包导入和原生挂载放在独立模块内，收集各行的 `BrowserHost.mount`，每个模块只调用一次 `demo/launch.ts` 的 `launch(import.meta.hot, layers)`。它会在更新前等待旧 Fiber 和所有行的资源释放。Vite 静态识别 `import.meta.hot.accept(`，把这行留在原生模块内调用新版 `mount`。页面骨架和 React 对照留在外层，只初始化一次。不能完整清理时不声明热更新边界。用 `node tests/dev.mjs` 在无 `lib/` 的临时副本中验证热更新、整页刷新和结构变更。

## 验证和例外

安装 README 所列浏览器。运行 `pnpm run build`、`pnpm run test:components <slug>`，核对首页链接、两份索引、键盘焦点、明暗对照和原生独立模式。集成时按 README 跑全量及真实 tarball 消费测试。包只公开根 ESM、相应声明和单份 CSS，禁止依赖内部路径。

修改共享原语、依赖或许可、增加非组件运行时助手、修改上游分类与别名、破坏兼容性时先协调，单独审查共享改动。升级上游时核查 `tests/coverage.mjs` 的固定版本与排除规则；破坏性变更在变更说明中列出迁移步骤。自动发现只核对对应关系，不证明行为完整。

## 为什么只生成索引，不自动公开整个目录

- [Lobe UI 构建](https://github.com/lobehub/lobe-ui/blob/2e7599a06479dbd769cdcd213ee70a5a32cd9567/tsdown.config.ts#L23-L46) 排序发现入口，[样式脚本](https://github.com/lobehub/lobe-ui/blob/2e7599a06479dbd769cdcd213ee70a5a32cd9567/config/componentStylesheets.ts#L4-L33) 发现样式，但[根导出](https://github.com/lobehub/lobe-ui/blob/2e7599a06479dbd769cdcd213ee70a5a32cd9567/src/index.ts#L30) 仍手写。这里保留显式名单，把它拆到各目录。
- [Element Plus 脚手架](https://github.com/element-plus/element-plus/blob/a0d5c4b13b8136bc8a5c52c3b6f3ea8ce2a2dfbb/scripts/gc.sh#L98-L115) 追加共享文件，另有[集中组件数组](https://github.com/element-plus/element-plus/blob/a0d5c4b13b8136bc8a5c52c3b6f3ea8ce2a2dfbb/packages/element-plus/component.ts#L128)。自动追加仍会发生合并冲突。
- [OpenCode](https://github.com/anomalyco/opencode/tree/f1125d3b05317016d68811ba806406a4c5f066c8/packages/ui/src/actions/button) 共置样式和实验页，[Apps SDK UI](https://github.com/openai/apps-sdk-ui/blob/0f00143c7a639906f1621fe58e1b6be7b5bea46d/tsconfig.build.json#L17-L23) 排除故事和测试。这里共置源码，只打包白名单产物，不开放通配子路径。
- [AI Elements](https://github.com/vercel/ai-elements/blob/3f8282d135ca36a51120a3400c9ff5e12bc1dc51/packages/scripts/src/generate-skills.ts#L151-L216) 从文档生成参考资料。这里从同一份目录清单生成组件索引和覆盖数据。

## npm 发布

`.github/workflows/publish.yml` 仅接受版本标签（如 `v2.0.0-rc.1`）或手动运行。手动运行请选择默认分支或匹配当前版本的标签。工作流校验版本、按锁文件构建并在独立项目验证预构建包。发布任务只接收已验证的 tgz，不执行依赖安装或包脚本。预发布版使用 `next`，正式版使用 `latest`。

首次发布前须在 npm 为该包配置 GitHub Actions Trusted Publisher，工作流文件名为 `publish.yml`，环境名留空，允许 `npm publish`。不要配置长期凭据。新包需要维护者先完成包名注册，详见 [npm 暂存发布](https://docs.npmjs.com/staged-publishing/) 和 [Trusted Publishing](https://docs.npmjs.com/trusted-publishers/)。

## 重新生成视频测试样片

在项目根目录使用 FFmpeg 7.1.6 和 libvpx。画面只有纯色背景、中心圆和绕行圆，无外部素材、字体或音轨。保持 480×270、24 fps、8 秒，以便测试逐帧播放、标记和章节跳转。

```sh
ffmpeg -v error -y -f lavfi -i 'color=c=0x132440:s=480x270:r=24:d=8' -vf "geq=lum='if(lt(hypot(X-240,Y-135),25),220,if(lt(hypot(X-240-155*cos(PI*T/2),Y-135-88*sin(PI*T/2)),15),160,lum(X,Y)))':cb='cb(X,Y)':cr='cr(X,Y)'" -an -map_metadata -1 -c:v libvpx -threads 1 -g 24 -b:v 300k -pix_fmt yuv420p -fflags +bitexact -flags:v +bitexact src/video/demo/orbit.webm
```
