# US-074 Delete Today Data Workflow Design

## Goal

为 Activity Watch 增加一个受控的“Delete Today's Data”主进程动作，用于一次性清理今天产生的截图文件、sample/activity 数据和当日日报记录，满足临时隐私清理场景。

## Approved Input

- Ralph PRD `US-074` 已定义本轮 story 范围和验收标准。
- 本文将 PRD 视为已批准设计输入，不再额外引入交互式确认。

## Design

### User-facing entrypoint

- 复用现有受控 action 模式。
- 新动作通过共享 `ACTION_IPC_CHANNELS`、preload `activityWatch.actions` facade、runtime action IPC participant 和 tray 菜单一起暴露。
- 动作命名为 `deleteTodayData`，避免 renderer 或 tray 直接操作数据库或文件系统。

### Deletion scope

- 删除今天所有 `samples` 记录，不区分 `captured` / `skipped` / `deleted`。
- 删除这些 sample 关联的 `activities`。
- 删除今天的 `daily_summaries` 记录。
- 删除今天 sample 指向的截图文件。
- 如果今天已有日报 markdown 文件，也一并删除。

### Date semantics

- “today” 按本地日历日计算，不按 UTC 日切分。
- 对 `samples.captured_at` 使用本地当天 `[startOfDayLocal, startOfNextDayLocal)` 对应的 UTC ISO 区间查询。
- 对 `daily_summaries.day` 使用本地 `YYYY-MM-DD` 字符串匹配。

### Storage layering

- 在 repository 层补最小删除契约，避免 action helper 内嵌 SQL。
- 主进程 action helper 只负责：
  - 计算今天的本地时间范围
  - 查询目标数据
  - 调用 repository 删除
  - 删除文件
  - 记录日志
  - 返回结构化结果

### Error handling

- 缺失文件按可恢复情况处理，不因为 `ENOENT` 中断删除流程。
- logger 为次要观测通道；删除主流程成功或失败才是权威结果。
- 如果主流程抛错，不应声称部分成功。

### Testing

- 先写主 action 的失败测试，锁定本地日期范围、文件删除和日志输出。
- 再补 runtime action IPC、preload、tray/electron menu 的接线测试。
- 最后跑 typecheck 和分支级测试。
