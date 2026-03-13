# Activity Watch

Instructions to install Xcode Command Line Tools:

1. Open Terminal and run:

```bash
xcode-select --install
```

2. Follow the GUI installer prompts.

3. After install, verify with:

```bash
xcode-select -p
```

This fixes "No Xcode or CLT version detected" / "gyp" errors when building native modules.

Activity Watch 当前以 macOS menubar 产品为主线：按固定间隔截图，调用 OpenAI-compatible 多模态模型推断当前工作内容，并把结构化结果写入本地 SQLite 与 Markdown summary。

仓库早期是 prototype，很多旧描述仍会提到 scaffold 或“正在组装中”的阶段；当前 README 以已经 productized workflow 为准，先告诉你如何构建、安装、首次启动和每天使用。更完整的操作说明见 [`docs/user-guide.md`](docs/user-guide.md)。

## Current Product Workflow

### Requirements

- macOS：需要真实验证截图、通知、开机启动等能力时必须在 macOS 上运行
- `npm` 10.x：仓库当前声明为 `npm@10.5.0`
- 一个可用的 Node.js 运行时，能够执行当前 Electron / Vite 工具链

### Build And Install

在仓库根目录执行：

```bash
npm install
```

如果这轮只做静态检查、单元测试或文档 story，不需要 Electron 二进制，也可以用更快的安装方式：

```bash
npm install --ignore-scripts
```

本地开发启动：

```bash
npm run dev
```

构建 unsigned macOS app：

```bash
npm run package:mac:unsigned
```

这个命令会先跑 `electron-vite build`，再调用 `electron-builder --dir --mac --publish never` 组装 `.app` 目录产物。默认输出目录是 `dist/`，实际 app bundle 会出现在 `dist/mac*/Activity Watch.app`。

推荐本地最短验证路径：

```bash
npm run typecheck
npm test
```

发布 release candidate 前，统一跑这条命令：

```bash
npm run verify:release-candidate
```

它会顺序执行 typecheck、Electron 构建、关键自动化 end-to-end workflow，以及基于 tracked test files 的全量 Vitest 校验。这里刻意不用裸 `npm test` 作为最终发布门禁，是为了避开当前工作区里可能存在的未跟踪本地 WIP 测试文件污染。

如果机器上缺少 Xcode Command Line Tools，`better-sqlite3` 的原生重建可能会让打包命令失败；先安装好命令行工具再重试。

## First Run

第一次成功启动 `dist/mac*/Activity Watch.app` 或 `npm run dev` 后，应用会先进入 onboarding，而不是直接静默开始后台采集。

首次启动建议按这个顺序完成：

1. 打开应用，进入 Welcome / Permissions / Model Setup / Review 四步 onboarding。
2. 在 macOS `System Settings` 里授权 `Screen Recording`，并按需确认 `Notifications` 与 `Accessibility`。
3. 配置 OpenAI-compatible 模型服务，填写 `model_provider`、`model_base_url`、`vision_model`、`summary_model`。
4. 输入 `model_api_key`。这个敏感字段不应写入仓库文件、SQLite 测试数据或 shell 历史，而应该保存在 macOS `Keychain`。
5. 完成 review 并保存设置，让应用切换到正常后台运行状态。

真实跑通 capture 流程时，需要关注这些 macOS 权限：

- `Screen Recording`：必需。没有这个权限，系统截图命令无法读取屏幕内容。
- `Notifications`：建议开启。当前 onboarding readiness 和本地完成/失败提示都会用到。
- `Accessibility`：v1 不强依赖。窗口标题采集是 best-effort，拿不到标题不应阻塞截图主流程。
- `Launch at Login`：可选。仅影响开机自启行为。

## Daily Menubar Use

完成 onboarding 后，应用会作为 menubar app 常驻。关闭 settings 或 onboarding 窗口不会退出应用；再次打开 app 应该复用现有实例，而不是启动第二个后台进程。

tray 菜单当前围绕日常使用提供这些动作：

- `Capture Now`
- `Generate Summary Now`
- `Delete Today's Data`
- `Open Summaries Folder`
- `Open Data Directory`
- `Pause` -> `For 30 Minutes` / `For 1 Hour` / `Until End of Day`
- `Resume`
- `Quit Activity Watch`

tray 同时会显示当前 runtime state、下次截图时间，以及今日 sample / analyzed 计数。日常排查时，优先用 `Open Summaries Folder` 和 `Open Data Directory` 查看本地输出，再决定是否执行 `Delete Today's Data`。

## Permissions

如果需要手动补授权，进入系统设置的 `Privacy & Security`，给应用授予 `Screen Recording`；其它权限按需开启即可。

## Local App Defaults

当前默认设置定义在 [`src/lib/domain/config.ts`](src/lib/domain/config.ts)：

- capture interval: `10` 分钟
- screenshot retention: `7` 天
- daily summary time: `21:30`
- excluded apps: 空列表
- launch at login: `false`

## Model Configuration

仓库里已经有 OpenAI-compatible vision provider，代码在 [`src/lib/analysis/provider.ts`](src/lib/analysis/provider.ts)。这里的配置键已经是当前产品工作流的一部分，而不是临时命名。

设计里约定的配置键包括：

- `model_provider`
- `model_base_url`
- `vision_model`
- `summary_model`

敏感信息单独存储：

- `model_api_key`

约束：

- `model_api_key` 不要写进仓库文件、SQLite 测试数据或 shell 历史，应该放在 macOS `Keychain`
- provider 目前按 OpenAI-compatible `/chat/completions` 接口组织请求
- 当你继续接主进程配置读取时，优先沿用上面的 key 名，不要再发明一套新命名

## Prototype History

这个仓库最早确实是 prototype，旧提交、旧设计文档和部分脚手架描述会保留那段历史。当前主线已经不是“只有壳子”的演示项目，而是围绕真实 productized workflow 持续补齐的 menubar app：

- 优先走 `npm run package:mac:unsigned` -> `dist/mac*/Activity Watch.app` 的构建与安装路径
- 首次启动以 onboarding、权限检查和模型配置为入口
- 每天使用以 tray 状态、Capture / Summary / Pause / Cleanup / 打开数据目录这些操作为主

如果你需要更细的操作说明、排障步骤和路径约定，请直接看 [`docs/user-guide.md`](docs/user-guide.md)，不要再把旧的 prototype 描述当成当前行为合同。

## Ralph Runner

Ralph 入口脚本是 [`scripts/ralph/ralph.sh`](scripts/ralph/ralph.sh)。

基础用法：

```bash
./scripts/ralph/ralph.sh --tool codex 1
```

参数说明：

- `--tool codex|amp|claude`: 选择 runner 调用的 agent CLI
- `max_iterations`: 可选的最大迭代次数，位置参数；例如 `1`、`5`、`10`

常用示例：

```bash
./scripts/ralph/ralph.sh --tool codex 5
CODEX_MODEL=gpt-5-codex ./scripts/ralph/ralph.sh --tool codex 3
SLEEP_SECONDS=1 ./scripts/ralph/ralph.sh --tool codex 10
```

脚本会读取并更新这些文件：

- [`scripts/ralph/prd.json`](scripts/ralph/prd.json)
- [`scripts/ralph/progress.txt`](scripts/ralph/progress.txt)
- [`scripts/ralph/run-logs/`](scripts/ralph/run-logs)

当前项目的 Ralph 约束：

- 把 PRD 里的 `branchName` 当逻辑运行标识，不要切到功能分支
- 直接在本地默认分支 `main` 上完成 story
- 完成后更新 `prd.json` 和 `progress.txt`
- 不要在 Ralph 迭代里自动 `push origin`

如果你要做发布前 release candidate 自检，优先执行：

```bash
npm run verify:release-candidate
```

## Useful Files

- [`docs/plans/2026-03-12-activity-watch-design.md`](docs/plans/2026-03-12-activity-watch-design.md): 当前批准的产品与技术设计
- [`docs/plans/2026-03-12-activity-watch.md`](docs/plans/2026-03-12-activity-watch.md): 初始实现拆解
- [`scripts/ralph/CODEX.md`](scripts/ralph/CODEX.md): Codex 专用 Ralph 指令
