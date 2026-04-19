# Playwright 初始化指南

本文档介绍如何在一个空文件夹中从零开始初始化 Playwright 测试项目。

## 前置要求

- 已安装 Node.js (建议 v16+)
- 已安装 npm (随 Node.js 一起安装)

## 初始化步骤

### 1. 创建项目目录并进入

```powershell
mkdir my-playwright-project
cd my-playwright-project
```

### 2. 初始化 npm 项目

```powershell
npm init -y
```

执行后会生成 `package.json` 文件。

### 3. 安装 Playwright

```powershell
npm install @playwright/test --save-dev
```

### 4. 初始化 Playwright 配置

```powershell
npx playwright init
```

此命令会：
- 创建 `playwright.config.ts` 配置文件
- 创建 `tests/` 目录
- 添加示例测试文件 `example.spec.ts`
- 在 `package.json` 中添加测试脚本

### 5. 安装浏览器

```powershell
npx playwright install
```

此命令会下载 Playwright 所需的浏览器：
- Chromium
- Firefox
- WebKit

## 项目结构

初始化完成后，项目目录结构如下：

```
my-playwright-project/
├── node_modules/              # 依赖包
├── tests/
│   └── example.spec.ts        # 示例测试文件
├── playwright.config.ts       # Playwright 配置文件
├── package.json               # npm 项目配置
└── package-lock.json          # 依赖版本锁定
```

## 常用命令

| 命令 | 说明 |
|------|------|
| `npx playwright test` | 运行所有测试 |
| `npx playwright test --ui` | 以 UI 模式运行测试 |
| `npx playwright test --headed` | 以有头模式运行（可见浏览器窗口） |
| `npx playwright test --debug` | 调试模式运行 |
| `npx playwright codegen` | 录制生成测试代码 |
| `npx playwright show-report` | 查看测试报告 |

## npm、npx、Playwright 的关系

- **npm**: 包管理工具，负责安装依赖
- **npx**: 包执行工具，负责运行本地安装的包命令
- **Playwright**: 被安装的测试框架包

**为什么用 npx 而不是全局安装？**

```powershell
# ❌ 不推荐：全局安装
npm install -g @playwright/test
playwright test

# ✅ 推荐：本地安装 + npx
npm install --save-dev @playwright/test
npx playwright test
```

本地安装的优势：
- 不同项目可使用不同版本的 Playwright
- 避免全局版本冲突
- 便于团队协作和 CI/CD 集成

## 验证安装

运行示例测试确认安装成功：

```powershell
npx playwright test
```

如果看到测试通过的信息，说明安装成功。

## 下一步

1. 编辑 `playwright.config.ts` 配置测试环境
2. 在 `tests/` 目录下编写自己的测试文件
3. 使用 `npx playwright codegen` 录制测试脚本
