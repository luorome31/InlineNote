# T003: Alt 键高亮反馈设计

## 概述

实现按住 Alt 键时的视觉反馈：当用户按住 Alt 并移动鼠标时，在当前命中的语义块级元素外围显示半透明虚线框，指示将要选中的内容区域。

## 架构

```
ElementSelector (已有)
    ↓ onSelect callback (mousemove 时触发)
HighlightController (新增)
    ├── isAltPressed 状态 (keydown/keyup 维护)
    ├── highlightLayer 引用 (避免重复创建)
    └── updateHighlight(block) 方法
```

### 文件结构

```
src/pages/content/
├── services/
│   ├── ElementSelector.ts      # 已有
│   └── HighlightController.ts  # 新增: Alt 高亮控制
├── hooks/
│   └── useElementSelector.ts   # 已有
├── index.tsx                   # 重构: 整合 HighlightController
```

## 核心设计

### 1. 高亮层结构

```html
<div
  class="__inlinenote_highlight"
  style="
  position: fixed;
  pointer-events: none;
  border: 2px dashed rgba(255, 200, 0, 0.6);
  border-radius: 4px;
  z-index: 2147483647;
  transition: all 0.1s ease;
"
></div>
```

### 2. 事件处理

| 事件            | 动作                                    |
| --------------- | --------------------------------------- |
| `keydown` (Alt) | 设置 isAltPressed=true，创建/显示高亮层 |
| `keyup` (Alt)   | 设置 isAltPressed=false，移除高亮层     |
| `mousemove`     | 高亮层跟随 block rect 更新位置          |

### 3. 样式隔离

- 使用 `__inlinenote_` 前缀避免冲突
- `pointer-events: none` 确保不阻挡鼠标事件
- `z-index: 2147483647` 最大值确保显示在最上层
- 虚线框: `2px dashed` + 半透明橙色

### 4. 位置计算

```typescript
function updateHighlight(block: SelectedBlock) {
  const { rect } = block;
  highlightLayer.style.left = `${rect.left}px`;
  highlightLayer.style.top = `${rect.top}px`;
  highlightLayer.style.width = `${rect.width}px`;
  highlightLayer.style.height = `${rect.height}px`;
}
```

## 接口设计

```typescript
// src/pages/content/services/HighlightController.ts
export class HighlightController {
  constructor(onBlockChange?: (block: SelectedBlock | null) => void);
  start(): void;
  stop(): void;
  dispose(): void; // 清理所有事件监听和高亮层
}
```

## 实现清单

- [ ] 创建 `src/pages/content/services/HighlightController.ts`
- [ ] 创建 `src/pages/content/services/HighlightController.test.ts`
- [ ] 重构 `src/pages/content/index.tsx` 整合 HighlightController
- [ ] 验证高亮显示/隐藏正确
- [ ] 验证多页面/iframe 场景不冲突
