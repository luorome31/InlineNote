# 开发进度日志 (Development Progress Log)

## Entry 文件命名规范

```
progress-{YYYY-MM-DD}-{short-slug}.md
```

**示例:**

- `progress-2026-03-26-project-init.md`
- `progress-2026-03-27-content-script-text-capture.md`

## Entry 文件内容格式

```markdown
# 进度标题

## 完成内容

[已实现的 Feature 或任务]

## 关联任务

- T001, T002, T003

## 关键变更

[主要代码变更点]

## 经验总结

[一句话提炼专业经验]
```

---

## Feature 进度汇总表

| T ID | 任务描述               | 状态    | 完成日期   | 经验                                                         | Commit  |
| ---- | ---------------------- | ------- | ---------- | ------------------------------------------------------------ | ------- |
| T001 | 项目工程化配置         | passed  | 2026-03-26 | 基于模板初始化项目时，第一步应补充测试框架和文档体系         | cfe9c5e |
| T002 | Content Script 骨架    | passed  | 2026-03-26 | 模块边界清晰利于测试驱动开发                                 | 7a12e50 |
| T003 | Alt 键高亮反馈         | passed  | 2026-03-26 | Shadow DOM 隔离样式避免污染宿主网页                          | d316562 |
| T004 | Shadow DOM 笔记卡片    | passed  | 2026-03-26 | insertAdjacentElement 定位比固定偏移更稳定                   | d316562 |
| T005 | Background Worker 骨架 | passed  | 2026-03-26 | chrome.runtime.connect 统一端口模式适合多 Tab 场景           | 4dbd0a6 |
| T006 | LLM API 通信           | passed  | 2026-03-27 | SSE 解析器需处理 TCP 分包导致的 JSON 不完整问题              | e8dfdba |
| T007 | 流式响应处理           | passed  | 2026-03-27 | Background 推送延迟实现打字机效果，Content Script 只负责追加 | 010da37 |
| T008 | 笔记数据模型           | pending | -          | -                                                            | -       |
| T009 | 数据持久化             | pending | -          | -                                                            | -       |
| T010 | 卡片交互功能           | passed  | 2026-03-27 | -                                                            | -       |
| T011 | Popup UI               | passed  | 2026-03-27 | -                                                            | -       |
| T012 | Options UI             | passed  | 2026-03-27 | -                                                            | -       |
| T013 | Markdown 导出          | pending | -          | -                                                            | -       |
| T014 | 快捷键体系             | passed  | 2026-03-27 | -                                                            | -       |
| T015 | 错误处理               | pending | -          | -                                                            | -       |
| T016 | 生产构建优化           | pending | -          | -                                                            | -       |
| T017 | Firefox 兼容           | pending | -          | -                                                            | -       |
| T018 | 端到端测试             | pending | -          | -                                                            | -       |
| T019 | Options 配置应用到 LLM | pending | -          | -                                                            | -       |
| T020 | Options 界面美化       | pending | -          | -                                                            | -       |

---

## 关联说明

- 每个 Entry 文件需在文件头部 front-matter 标注 `commit:` 和 `tasks:` 字段
- 任务完成后更新 `feature-task-list.json` 中对应任务状态为 `passed`
- 问题解决经验同步更新至 `problem-solved/development-problem-log.md`
