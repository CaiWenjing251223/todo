# 待办事项应用（Express 版本）

这是一个基于 Docker 的示例待办事项（Todo List）全栈应用，后端使用 **Express** 框架。项目演示了 Docker 的一系列最佳实践，包括多阶段 Dockerfile、Compose 编排、Compose Watch 热更新、Traefik 反向代理路由，以及后端自动化测试。

> 📌 本仓库还有一个 **Koa 版本**（在 main 分支上，额外实现了 JWT 用户认证系统）。两个版本功能与架构基本一致，仅后端框架不同，适合对照学习 Express 与 Koa 的写法差异。

## 技术栈

| 层次 | 技术 |
| ---- | ---- |
| 前端 | React + TypeScript + Vite |
| 后端 | Node.js + Express 5 + TypeScript（nodemon 热重载） |
| 数据库 | MySQL 9.3（附 phpMyAdmin 可视化管理） |
| 反向代理 | Traefik v3.6（通过 Docker Socket 自动发现服务） |
| 容器化 | Docker + Docker Compose（多阶段构建 + Watch） |

## 应用架构

```
浏览器
  │
  ▼
Traefik 反向代理（80 端口）
  ├── Host=localhost 且路径 /api/*  ──▶ backend（Express，3000 端口）
  ├── Host=localhost                ──▶ client（Vite 开发服务器，5173 端口）
  └── Host=db.localhost             ──▶ phpMyAdmin（80 端口）

backend ──▶ mysql（todos 数据库，数据持久化到宿主机 D:\docker-data\mysql）
```

- **生产模式**：前端编译为静态 HTML/CSS/JS，由后端直接作为静态资源提供服务（无服务端渲染）。
- **开发模式**：前后端拆分为两个独立服务——Vite 负责前端热更新，nodemon 负责后端热重载，由 Traefik 统一入口并模拟生产环境的路由行为。
- 本版本的 Traefik 通过挂载 Docker Socket（`--providers.docker`）监听容器事件，根据各服务的 labels 自动生成路由规则，无需额外的静态配置文件。

## 功能特性

- ✅ 待办事项的增、删、改、查
- ✅ 代码热更新：修改前后端代码无需重建容器即可生效
- ✅ phpMyAdmin 可视化查看数据库，方便调试

## API 接口

| 方法 | 路径 | 说明 |
| ---- | ---- | ---- |
| GET | `/api/greeting` | 问候语 |
| GET | `/api/items` | 获取待办事项列表 |
| POST | `/api/items` | 新增待办事项 |
| PUT | `/api/items/:id` | 更新待办事项 |
| DELETE | `/api/items/:id` | 删除待办事项 |

## 快速开始

### 前置要求

- 已安装 [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- 宿主机存在目录 `D:\docker-data\mysql`（MySQL 数据通过 Bind Mount 持久化到此目录，首次启动前请手动创建）

### 启动项目

```bash
git clone https://github.com/CaiWenjing251223/todo.git
cd todo
docker compose up --watch
```

首次启动会从 Docker Hub 拉取若干镜像并构建项目镜像，稍等片刻应用即可运行，**无需在本机安装 Node.js、MySQL 等任何依赖**。

启动后访问：

| 地址 | 说明 |
| ---- | ---- |
| [http://localhost](http://localhost) | 应用主界面 |
| [http://db.localhost](http://db.localhost) | phpMyAdmin 数据库管理界面（已配置免登录直连） |

> 大多数浏览器都能正确解析 `*.localhost`，一般不需要修改 hosts 文件。

### 开发体验

`--watch` 模式启用了 Compose Watch：

- 修改 `client/src` 或 `backend/src` 下的代码 → **自动同步**到容器并热重载
- 修改 `package.json` → 自动**重建**对应镜像

### 停止与清理

```bash
# 停止并移除容器（数据保留在 D:\docker-data\mysql，不会丢失）
docker compose down
```

## 运行测试

后端使用 Jest 进行接口测试（测试文件位于 `backend/spec/`）：

```bash
# 在本地运行（需先安装依赖）
cd backend
npm install
npm test

# 或在构建镜像时运行（test 阶段会自动执行测试）
docker build --target test .
```

## 项目结构

```
├── Dockerfile              # 多阶段构建：client-dev / client-build / backend-dev / test / final
├── compose.yaml            # 开发环境编排（含 Traefik 路由标签与 Watch 配置）
├── backend/                # Express 后端
│   ├── src/
│   │   ├── index.ts        # 入口：注册中间件与路由
│   │   ├── routes/         # API 路由
│   │   └── persistence/    # 数据持久层（MySQL / SQLite）
│   └── spec/               # Jest 接口测试
└── client/                 # React 前端
    └── src/
        └── components/     # 组件
```

## 与 Koa 版本的对照

| 对比项 | 本版本（Express） | Koa 版本 |
| ------ | ---------------- | -------- |
| 后端框架 | Express 5 | Koa 3 + @koa/router |
| 路由处理 | `(req, res)` | `(ctx, next)` |
| 请求体解析 | `express.json()` | `koa-bodyparser` |
| 用户认证 | 无 | JWT + HttpOnly Cookie + bcryptjs |
| Traefik 配置 | Docker Socket 自动发现 | 静态/动态配置文件 |

## 安全说明

- 数据库密码等凭据仅用于本地开发，**生产环境请勿在 Compose 文件中硬编码**，改用环境变量或 Docker Secrets。
