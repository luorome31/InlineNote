# T001: 项目工程化配置设计

## 概述

为 InlineNote 完善工程化配置：添加完整 Prettier 设置，优化 CI/CD 工作流，建立可靠的持续集成基础。

## 1. Prettier 配置

### 新增文件

| 文件              | 用途                                    |
| ----------------- | --------------------------------------- |
| `.prettierrc`     | Prettier 规则                           |
| `.prettierignore` | 忽略 dist/、node_modules/、\*.config.js |

### Prettier 规则 (.prettierrc)

```json
{
  "semi": true,
  "singleQuote": true,
  "tabWidth": 2,
  "trailingComma": "es5",
  "printWidth": 100,
  "bracketSpacing": true,
  "arrowParens": "always"
}
```

### 修改文件

| 文件               | 变更                                                                |
| ------------------ | ------------------------------------------------------------------- |
| `package.json`     | 添加 `format` 脚本：`prettier --write "src/**/*.{ts,tsx,json,css}"` |
| `package.json`     | lint-staged 中 ts/tsx 文件添加 `prettier --write`                   |
| `eslint.config.js` | 从 ignores 中移除 `*.config.js`（配置也需要格式化）                 |

### format 脚本

```json
"format": "prettier --write \"src/**/*.{ts,tsx,json,css,md}\"",
"format:check": "prettier --check \"src/**/*.{ts,tsx,json,css,md}\""
```

### lint-staged 更新

```json
"lint-staged": {
  "*.{ts,tsx}": [
    "eslint --fix",
    "prettier --write"
  ],
  "*.test.{ts,tsx}": [
    "vitest run"
  ],
  "*.{json,md}": [
    "prettier --write"
  ]
}
```

## 2. CI/CD 工作流

### 新流程

```
on: push + pull_request
jobs:
  quality:
    runs: typecheck + lint (并行)
  test:
    needs: quality
    runs: test
  build:
    needs: test
    runs: build
```

### 详细步骤

```yaml
jobs:
  typecheck:
    runs: npx tsc --noEmit

  lint:
    runs: npm run lint

  test:
    needs: [typecheck, lint]
    runs: npm run test:run

  build:
    needs: test
    runs: npm run build:chrome
```

### 修改文件

| 文件                       | 变更                   |
| -------------------------- | ---------------------- |
| `.github/workflows/ci.yml` | 重构为完整质量门禁流程 |

## 3. 验证命令

| 命令                   | 用途                |
| ---------------------- | ------------------- |
| `npm run format`       | 格式化所有文件      |
| `npm run format:check` | 检查格式（CI 用）   |
| `npm run lint`         | ESLint 检查         |
| `npm run typecheck`    | TypeScript 类型检查 |
| `npm run test:run`     | 运行测试（单次）    |

## 4. 实现清单

- [ ] 创建 `.prettierrc`
- [ ] 创建 `.prettierignore`
- [ ] 更新 `package.json` scripts
- [ ] 更新 `package.json` lint-staged
- [ ] 更新 `eslint.config.js` ignores
- [ ] 重构 `.github/workflows/ci.yml`
- [ ] 运行验证确保所有命令正常
