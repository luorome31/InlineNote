# T002: Content Script 骨架设计

## 概述

实现 Content Script 的文本捕获核心逻辑：监听鼠标移动、获取命中元素、向上遍历找到语义块级元素。

## 架构

```
src/pages/content/
├── index.tsx              # 入口，注册事件监听
├── services/
│   └── ElementSelector.ts  # 核心选择逻辑
├── hooks/
│   └── useElementSelector.ts  # React Hook 封装
└── types/
    └── content.types.ts    # 类型定义
```

## 核心设计

### 1. 事件监听

- 使用 `document.addEventListener('mousemove', ...)` 监听全局鼠标移动
- 添加 `throttle` 节流（16ms，约60fps）避免过于频繁

### 2. 元素获取

```typescript
const element = document.elementFromPoint(clientX, clientY);
```

### 3. 语义块级元素遍历

- 定义 `BLOCK_ELEMENTS = ['p', 'div', 'section', 'article', 'blockquote', 'li', 'td', 'th', 'h1-h6', 'figcaption', 'figure']`
- 从命中元素向上遍历 parentElement
- 过滤条件：
  - 跳过 `<a>`, `<button>`, `<input>`, `<select>`, `<textarea>` 等交互元素
  - 跳过过短的内联内容（文本长度 < 20 字符）
  - 跳过隐藏元素（display:none, visibility:hidden, opacity:0, hidden 属性）

### 4. 输出接口

```typescript
interface SelectedBlock {
  element: HTMLElement;
  text: string;
  rect: DOMRect;
}
```

## 文件清单

### 新增文件

| 文件                                            | 用途                    |
| ----------------------------------------------- | ----------------------- |
| `src/pages/content/services/ElementSelector.ts` | 元素选择核心逻辑        |
| `src/pages/content/hooks/useElementSelector.ts` | React Hook 封装         |
| `src/pages/content/types/content.types.ts`      | Content Script 类型定义 |

### 修改文件

| 文件                          | 变更             |
| ----------------------------- | ---------------- |
| `src/pages/content/index.tsx` | 重构为使用新架构 |

### 测试文件

| 文件                                                 | 用途     |
| ---------------------------------------------------- | -------- |
| `src/pages/content/services/ElementSelector.test.ts` | 单元测试 |

## 实现清单

- [ ] 创建 `src/pages/content/types/content.types.ts`
- [ ] 创建 `src/pages/content/services/ElementSelector.ts`
- [ ] 创建 `src/pages/content/hooks/useElementSelector.ts`
- [ ] 重构 `src/pages/content/index.tsx`
- [ ] 编写 `ElementSelector.test.ts`
- [ ] 验证测试通过
