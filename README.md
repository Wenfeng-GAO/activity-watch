# Activity Watch

Activity Watch 是一个 macOS menubar 应用原型：按固定间隔截图，调用云端多模态模型推断当前工作内容，把结构化结果落到本地 SQLite 和 Markdown summary。

当前仓库已经具备 Electron + Vite + TypeScript + React 基础骨架、SQLite 存储层、分析与 summary 纯逻辑，以及 Ralph 迭代脚本；完整的应用组装仍在继续。

## Local Setup

### Requirements

- macOS: 需要真实验证截图、通知、开机启动等能力时必须在 macOS 上运行
- `npm` 10.x: 仓库当前声明为 `npm@10.5.0`
- 一个可用的 Node.js 运行时，能够执行当前 Electron / Vite 工具链

### Install

在仓库根目录执行：

```bash
npm install
```

如果这轮只是做静态检查、单元测试或文档故事，不需要 Electron 二进制，也可以用更快的安装方式：

```bash
npm install --ignore-scripts
```

### Development Commands

```bash
npm run dev
npm run build
npm run package:mac:unsigned
npm run preview
npm run typecheck
npm test
```

推荐本地最短验证路径：

```bash
npm run typecheck
npm test
```

## Packaging

如果要生成本机可运行的 unsigned macOS app，在仓库根目录执行：

```bash
npm run package:mac:unsigned
```

这个命令会先跑 `electron-vite build`，再调用 `electron-builder --dir --mac --publish never` 组装 `.app` 目录产物。

产物位置：

- 默认输出目录是 `dist/`
- 实际 app bundle 会出现在 `dist/mac*/Activity Watch.app`，具体子目录名取决于当前机器架构和 `electron-builder` 输出

如果机器上缺少 Xcode Command Line Tools，`better-sqlite3` 的原生重建可能会让打包命令失败；先安装好命令行工具再重试。

## Permissions

真实跑通 capture 流程时，需要关注这些 macOS 权限：

- `Screen Recording`: 必需。没有这个权限，系统截图命令无法读取屏幕内容。
- `Accessibility`: v1 不强依赖。窗口标题采集是 best-effort，拿不到标题不应阻塞截图主流程。
- `Notifications`: 可选。仅影响本地通知提醒。
- `Launch at Login`: 可选。仅影响开机自启行为。

如果需要手动授权，进入系统设置的 `Privacy & Security`，给应用授予 `Screen Recording`；其它权限按需开启即可。

## Local App Defaults

当前默认设置定义在 [`src/lib/domain/config.ts`](src/lib/domain/config.ts)：

- capture interval: `10` 分钟
- screenshot retention: `7` 天
- daily summary time: `21:30`
- excluded apps: 空列表
- launch at login: `false`

## Model Configuration

仓库里已经有 OpenAI-compatible vision provider，代码在 [`src/lib/analysis/provider.ts`](src/lib/analysis/provider.ts)。目前更适合把模型配置理解为“已确定的本地配置合同”，而不是“已经全部接通的 UI 配置页”。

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

## Useful Files

- [`docs/plans/2026-03-12-activity-watch-design.md`](docs/plans/2026-03-12-activity-watch-design.md): 当前批准的产品与技术设计
- [`docs/plans/2026-03-12-activity-watch.md`](docs/plans/2026-03-12-activity-watch.md): 初始实现拆解
- [`scripts/ralph/CODEX.md`](scripts/ralph/CODEX.md): Codex 专用 Ralph 指令
