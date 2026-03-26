# 项目模板初始化问题

## 问题描述

从 vite-web-extension 模板初始化项目后，发现缺少测试框架配置，无法直接运行 Vitest。需要手动集成测试基础设施。

## 解决方案

1. 安装 Vitest 及相关依赖：
   ```bash
   yarn add -D vitest @vitest/ui jsdom @vitejs/plugin-react
   ```

2. 创建 `vitest.config.ts`：
   ```typescript
   import { defineConfig } from 'vitest/config'
   import react from '@vitejs/plugin-react'
   import tsconfigPaths from 'vite-tsconfig-paths'

   export default defineConfig({
     plugins: [react(), tsconfigPaths()],
     test: {
       environment: 'jsdom',
       globals: true,
       setupFiles: ['./src/test/setup.ts']
     }
   })
   ```

3. 创建测试 setup 文件和目录结构

## 经验总结

**Chrome Extension MV3 项目应从一开始配置测试框架，避免后续重构时缺乏回归保护。**

## Commit
`cfe9c5e` (Initial commit)
