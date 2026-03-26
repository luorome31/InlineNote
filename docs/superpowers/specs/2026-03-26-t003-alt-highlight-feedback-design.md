# T003: Alt 键高亮反馈设计

## 概述

实现按住 Alt 键时的视觉反馈：当用户按住 Alt 并移动鼠标时，在当前命中的语义块级元素外围显示半透明虚线框，指示将要选中的内容区域。

## 架构

```
ElementSelector (已有)
    ↓ onSelect callback (mousemove 时触发)
HighlightController (新增)
    ├── highlightLayer 引用 (避免重复创建)
    ├── lastRect 缓存 (用于 Alt 按下时立即定位)
    ├── updateHighlightPosition(rect) 方法
    └── blur 事件处理 (Alt+TAB 切换时清除高亮)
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
  box-sizing: border-box;
"
></div>
```

### 2. 事件处理

| 事件            | 动作                                 |
| --------------- | ------------------------------------ |
| `keydown` (Alt) | 创建高亮层，若有缓存 rect 则立即定位 |
| `keyup` (Alt)   | 移除高亮层                           |
| `blur` (window) | 移除高亮层（处理 Alt+TAB 切换场景）  |
| `mousemove`     | 高亮层跟随 block rect 更新位置       |

### 3. 样式隔离

- 使用 `__inlinenote_` 前缀避免冲突
- `pointer-events: none` 确保不阻挡鼠标事件
- `z-index: 2147483647` 最大值确保显示在最上层
- `box-sizing: border-box` 确保 border 不撑大尺寸
- 虚线框: `2px dashed` + 半透明橙色

### 4. 位置计算

```typescript
updateHighlightPosition(rect: { left: number; top: number; width: number; height: number }): void {
  this.lastRect = rect;
  if (!this.highlightLayer) return;
  this.highlightLayer.style.left = `${rect.left}px`;
  this.highlightLayer.style.top = `${rect.top}px`;
  this.highlightLayer.style.width = `${rect.width}px`;
  this.highlightLayer.style.height = `${rect.height}px`;
}
```

## 接口设计

```typescript
// src/pages/content/services/HighlightController.ts
export class HighlightController {
  start(): void;
  dispose(): void; // 清理所有事件监听和高亮层
  updateHighlightPosition(rect: { left: number; top: number; width: number; height: number }): void;
}
```

## 实现清单

- [x] 创建 `src/pages/content/services/HighlightController.ts`
- [x] 创建 `src/pages/content/services/HighlightController.test.ts`
- [x] 重构 `src/pages/content/index.tsx` 整合 HighlightController
- [x] 验证高亮显示/隐藏正确
- [x] 验证 Alt+TAB 切换时高亮清除
