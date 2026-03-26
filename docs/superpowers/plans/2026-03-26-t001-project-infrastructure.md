# T001: 项目工程化配置实现计划

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 添加完整 Prettier 配置，完善 CI/CD 工作流（typecheck → lint → test → build）。

**Architecture:** 通过添加 `.prettierrc`/`.prettierignore` 完成 Prettier 配置，更新 `package.json` scripts 和 lint-staged，重构 CI workflow 实现质量门禁。

**Tech Stack:** Prettier, ESLint, Vitest, TypeScript, GitHub Actions

---

## Chunk 1: Prettier 配置

### Files

- Create: `.prettierrc`
- Create: `.prettierignore`
- Modify: `package.json` (scripts + lint-staged)
- Modify: `eslint.config.js`

- [ ] **Step 1: 创建 .prettierrc**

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

- [ ] **Step 2: 创建 .prettierignore**

```
dist/
node_modules/
*.config.js
*.config.ts
```

- [ ] **Step 3: 更新 package.json scripts**

在 `"scripts"` 中添加:

```json
"format": "prettier --write \"src/**/*.{ts,tsx,json,css,md}\"",
"format:check": "prettier --check \"src/**/*.{ts,tsx,json,css,md}\""
```

- [ ] **Step 4: 更新 package.json lint-staged**

将 lint-staged 更新为:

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

- [ ] **Step 5: 更新 eslint.config.js**

修改 ignores 从:

```js
{
  ignores: ['dist/**', 'node_modules/**', '*.config.js'];
}
```

改为:

```js
{
  ignores: ['dist/**', 'node_modules/**'];
}
```

---

## Chunk 2: CI/CD 工作流

### Files

- Modify: `.github/workflows/ci.yml`

- [ ] **Step 1: 重构 ci.yml**

将 workflow 改为:

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  typecheck:
    name: Type Check
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: 'yarn'
      - run: yarn install --frozen-lockfile
      - run: yarn typecheck

  lint:
    name: Lint
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: 'yarn'
      - run: yarn install --frozen-lockfile
      - run: yarn lint

  test:
    name: Test
    runs-on: ubuntu-latest
    needs: [typecheck, lint]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: 'yarn'
      - run: yarn install --frozen-lockfile
      - run: yarn test:run

  build:
    name: Build Chrome
    runs-on: ubuntu-latest
    needs: [test]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: 'yarn'
      - run: yarn install --frozen-lockfile
      - run: yarn build:chrome
      - uses: actions/upload-artifact@v4
        with:
          name: vite-web-extension-chrome
          path: dist_chrome
```

---

## Chunk 3: 验证

### Files

- Verify: 所有命令正常运行

- [ ] **Step 1: 验证 format 命令**

```bash
npm run format
```

Expected: 格式化成功，无错误

- [ ] **Step 2: 验证 format:check 命令**

```bash
npm run format:check
```

Expected: 退出码 0

- [ ] **Step 3: 验证 typecheck 命令**

```bash
npm run typecheck
```

Expected: 退出码 0

- [ ] **Step 4: 验证 lint 命令**

```bash
npm run lint
```

Expected: 退出码 0

- [ ] **Step 5: 验证 test 命令**

```bash
npm run test:run
```

Expected: 所有测试通过

---

## Chunk 4: 提交

- [ ] **Step 1: 提交代码**

```bash
git add .prettierrc .prettierignore package.json eslint.config.js .github/workflows/ci.yml
git commit -m "feat(T001): 配置 Vitest 测试框架、ESLint、Prettier，建立 CI/CD 基础"
```

- [ ] **Step 2: 更新 feature-task-list.json**

将 T001 status 改为 `passed`

- [ ] **Step 3: 添加进度记录**

在 `docs/progress-log/progress-entries/` 创建 `2026-03-26-t001-project-infrastructure.md` 记录完成情况
