# Activity Watch Productization Design

## Goal

把当前的 Activity Watch 原型推进成一个可在 macOS 本机直接安装、首次配置、后台运行、自动截图、自动分析并生成日报的 menubar app。

## Product Scope

### In Scope

- 仅支持 macOS 本机单用户运行
- 开发版 `.app` 可双击启动，不要求签名和公证
- 首次启动向导
- menubar 常驻与后台运行
- 每 10 分钟全屏截图
- 基于默认排除名单跳过敏感应用
- 云端多模态分析
- 本地 SQLite 与文件系统持久化
- 每天固定时间自动生成 Markdown 日报
- 支持从 menubar 手动补截图、补生成日报
- 设置页中配置模型、调度、保留策略和开机启动

### Out of Scope

- 多用户、账号体系、云同步
- Apple 签名、公证、自动更新
- 周报、月报、跨设备访问
- 完整主窗口和复杂统计面板
- 完全本地模型分析

## Product Decisions

- 形态：纯 menubar app，加首次启动向导和设置窗口
- 安装：开发版本机可运行 app
- 模型配置：应用内设置页填写 `base URL / model / API key`
- 截图策略：默认全屏截图
- 日报策略：固定时间自动生成，同时支持手动补生成
- 隐私策略：内置默认排除名单，截图默认保留 7 天

## User Experience

### First Run

1. 用户双击打开 app。
2. 若尚未完成引导，自动打开首次启动向导。
3. 向导按顺序完成：
   - 说明产品行为和隐私边界
   - 检查并引导 `Screen Recording`
   - 可选开启通知和开机启动
   - 配置模型 provider、模型名和 API key
   - 确认截图间隔、日报时间、保留天数和默认排除名单
4. 配置完成后 app 收起到 menubar，并进入 `running` 状态。

### Daily Use

- 日常主要通过 menubar 使用
- 菜单项显示运行状态、下次截图时间、今日采样和分析数量
- 用户可随时暂停 30 分钟、1 小时或到当天结束
- 用户可手动触发一次截图或手动生成今日日报
- 需要调整配置时打开设置窗口

## Runtime Architecture

### Main Process

负责：

- Electron app 生命周期
- 单实例控制
- menubar / tray
- 首次启动向导窗口和设置窗口
- IPC 注册
- 权限状态检查
- 调度器与后台服务编排

### Services

#### Settings Service

- 读取和保存用户设置
- 写入 SQLite 配置项
- API key 读写 macOS Keychain
- 暴露“是否已完成可运行配置”的判定

#### Permission Service

- 检查 `Screen Recording`
- 检查通知权限
- 生成引导跳转所需的系统设置入口

#### Capture Service

- 判断当前是否暂停
- 判断是否命中排除名单
- 获取前台应用和窗口标题
- 执行全屏截图
- 创建 sample 记录

#### Analysis Queue

- 查询待分析 sample
- 发起视觉模型请求
- 校验和归一化返回 JSON
- 写入 activities
- 维护失败重试和错误状态

#### Summary Service

- 聚合当日 activities
- 合并连续时段
- 计算分类时长
- 生成 Markdown 日报并落盘
- 记录 `daily_summaries` 状态

#### Cleanup Service

- 删除过期截图文件
- 将删除结果回写 sample

## App State Model

### App States

- `onboarding`
- `needs_permission`
- `needs_model_config`
- `running`
- `paused`
- `degraded`

### Sample States

- `captured`
- `skipped`
- `deleted`

### Analysis States

- `pending`
- `success`
- `failed`

## Windows And Surfaces

### Menubar

第一版菜单包含：

- 当前状态
- 下次截图时间
- 今日采样数
- 今日已分析数
- `Capture Now`
- `Generate Summary Now`
- `Pause 30 Minutes`
- `Pause 1 Hour`
- `Pause Until End of Day`
- `Resume`
- `Open Settings`
- `Open Summaries Folder`
- `Open Data Directory`
- `Quit`

### Onboarding Window

四步：

1. Welcome
2. Permissions
3. Model Configuration
4. Review Defaults

### Settings Window

包含：

- Capture interval
- Summary time
- Screenshot retention days
- Excluded apps
- Launch at login
- Model base URL
- Vision model
- Summary model
- API key
- Test connection

## Data Storage

### SQLite

- `app_settings`
- `samples`
- `activities`
- `daily_summaries`

### Filesystem

```text
~/Library/Application Support/activity-watch/
  app.db
  screenshots/YYYY-MM-DD/*.png
  summaries/YYYY-MM-DD.md
  logs/main.log
```

## Privacy And Safety

- 命中排除应用时只写 skipped sample，不截图
- 截图保留 7 天，结构化记录长期保留
- API key 仅存 Keychain
- 不把截图和密钥写入仓库
- 提供 `Open Data Directory`
- 提供 `Delete Today Data`

## Packaging Target

第一版工程交付标准：

- `npm run build` 产出可运行 Electron 包
- 可在本机生成 `.app`
- 双击可启动
- 首次完成向导后能收起到 menubar
- 关闭设置窗口后 app 继续后台运行

## Story Sizing Policy

这一轮 Ralph stories 必须比 v1 更小、更严格：

- 每个 story 只做一个清晰的产品切片
- 单个 story 必须能在一次 Ralph 迭代内完成
- 不允许把“主进程壳 + IPC + 页面 + 存储”捆成一条 story
- UI story 必须附带可见验证
- 后台逻辑 story 必须附带测试或命令级验证
- 最后一组 story 必须是完整产品端到端自助验收，而不是只停留在单元测试和集成测试

以下旧类故事需要拆细：

- “Create main process entry” 应拆成 app 启动、单实例、tray、窗口管理、IPC 注册
- “Build settings page” 应拆成模型表单、调度表单、保存状态、连接测试、错误提示
- “Create analysis queue worker” 应拆成队列选取、单条处理、重试策略、状态落库
- “Create summary generation job” 应拆成聚合查询、markdown 输出、手动触发、定时触发

## Milestones

1. Real Electron shell
2. Onboarding and settings closure
3. Background capture closure
4. Analysis closure
5. Daily summary closure
6. Packaging and usability hardening
7. Full product self-validation with end-to-end tests
