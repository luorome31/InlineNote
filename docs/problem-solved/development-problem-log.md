# 问题解决日志 (Development Problem Log)

## Entry 文件命名规范

```
problem-{YYYY-MM-DD}-{short-slug}.md
```

**示例:**
- `problem-2026-03-26-shadow-dom-isolation.md`
- `problem-2026-03-27-streaming-sse-parsing.md`

## Entry 文件内容格式

```markdown
# 问题标题

## 问题描述
[详细描述遇到的技术难点]

## 解决方案
[具体实现方式]

## 关键代码
[核心代码片段，可选]

## 经验总结
[一句话提炼专业经验]
```

---

## 问题解决汇总表

| # | 日期 | 问题简述 | 经验 | Commit |
|---|------|----------|------|--------|
| 1 | 2026-03-26 | 项目模板初始化缺少测试框架 | Chrome Extension MV3 项目应从一开始配置测试框架 | cfe9c5e |
| 2 | 2026-03-27 | Port 与 sendMessage 通信方式混用 | Content Script 与 Background 通信方式必须统一，不能混用 Port 和 sendMessage | - |

---

## 关联说明

- 每个 Entry 文件需在文件头部 front-matter 标注 `commit:` 字段
- 问题解决后更新 `feature-task-list.json` 对应任务状态
- 经验总结将同步更新至 `progress-log/development-progress-log.md`
