# process.env 环境变量详解

## 疑问：process.env.MYSQL_HOST 中 process 是会在整个项目下找吗？

**答案：不是。`process` 是 Node.js 的全局对象，`process.env` 读取的是运行时的环境变量，不是"在项目下找"。**

---

## 1. process 是什么

### 定义

| 概念 | 含义 |
|------|------|
| `process` | Node.js 的全局对象，代表当前运行的进程 |
| `process.env` | 包含所有环境变量的对象 |
| `MYSQL_HOST` | 具体的环境变量名 |

### 代码中的使用

```typescript
// backend/src/persistence/index.ts
const db: Database = process.env.MYSQL_HOST
    ? require('./mysql')      // 有 MYSQL_HOST，用 MySQL
    : require('./sqlite');    // 没有，用 SQLite
```

**作用：** 根据环境变量决定使用哪种数据库。

---

## 2. 环境变量从哪里来

**不是从项目代码里找的，而是从"运行环境"传入的。**

### 来源对比

| 来源 | 方式 | 示例 |
|------|------|------|
| **操作系统** | 系统级别的配置 | Windows 系统环境变量 |
| **Docker 配置** | compose.yaml 中定义 | 本项目使用的方式 |
| **命令行传入** | 启动时临时指定 | `MYSQL_HOST=db node app.js` |
| **.env 文件** | 本地开发常用 | `.env` 文件（本项目未使用）|

---

## 3. 本项目中的定义

### compose.yaml 中的环境变量

```yaml
backend:
  image: backend
  environment:          # ← 这里定义了环境变量
    MYSQL_HOST: db      # ← 值是 "db"（容器名）
    MYSQL_USER: root
    MYSQL_PASSWORD: secret
    MYSQL_DB: todos
```

**Docker 启动 backend 容器时，会把这些环境变量传入 Node.js 进程。**

---

## 4. 工作流程

### 完整流程图

```
docker-compose up
    ↓
Docker 读取 compose.yaml
    ↓
启动 backend 容器
    ↓
Docker 设置容器内的环境变量：
  MYSQL_HOST=db
  MYSQL_USER=root
  MYSQL_PASSWORD=secret
  ...
    ↓
Node.js 应用启动
    ↓
执行代码：process.env.MYSQL_HOST
    ↓
返回 "db"
    ↓
const db = require('./mysql')  // 使用 MySQL
```

---

## 5. 如果没有设置会怎样

### 代码逻辑

```typescript
const db: Database = process.env.MYSQL_HOST
    ? require('./mysql')      // 有值，走这个分支
    : require('./sqlite');    // 没值（undefined），走这个分支
```

### 两种情况对比

| 情况 | process.env.MYSQL_HOST | 结果 | 使用的数据库 |
|------|------------------------|------|-------------|
| **定义了** | `"db"` | 真值 | MySQL |
| **没定义** | `undefined` | 假值 | SQLite |

### 默认值处理

```typescript
// 方式一：三元运算符（本项目使用）
const db = process.env.MYSQL_HOST ? mysql : sqlite;

// 方式二：逻辑或提供默认值
const host = process.env.MYSQL_HOST || 'localhost';

// 方式三：解构默认值
const { MYSQL_HOST = 'localhost', MYSQL_USER = 'root' } = process.env;
```

---

## 6. 为什么使用环境变量

### 好处

| 好处 | 说明 |
|------|------|
| **配置与代码分离** | 不用改代码就能切换数据库 |
| **安全性** | 密码等敏感信息不写在代码里 |
| **灵活性** | 不同环境（开发/测试/生产）用不同配置 |
| **容器化友好** | Docker 通过环境变量注入配置 |

### 实际场景

```yaml
# 开发环境：用 SQLite（简单）
backend:
  environment: []  # 不设置 MYSQL_HOST，默认用 SQLite

# 生产环境：用 MySQL（正式）
backend:
  environment:
    MYSQL_HOST: mysql.production.com
    MYSQL_USER: app_user
    MYSQL_PASSWORD: ${DB_PASSWORD}  # 从机密管理读取
```

---

## 7. 如何查看所有环境变量

### 在 Node.js 中打印

```typescript
// 打印所有环境变量
console.log(process.env);

// 打印特定的环境变量
console.log(process.env.MYSQL_HOST);  // "db" 或 undefined
```

### 在 Docker 容器中查看

```bash
# 进入容器
docker exec -it <container_id> sh

# 查看环境变量
env
# 或
echo $MYSQL_HOST
```

---

## 8. 一句话总结

> **`process.env` 不是去项目里"搜索"，而是读取运行时已传入的"配置参数"。就像函数的参数，调用时传入什么，函数里就拿到什么。**

---

## 9. 类比理解

| 类比 | process | process.env | 环境变量配置 |
|------|---------|-------------|-------------|
| **函数** | 函数本身 | 参数对象 | 调用时传入的参数 |
| **餐厅** | 厨师 | 订单要求 | 顾客点的菜 |
| **手机** | 手机系统 | 设置选项 | 用户设置的偏好 |
| **游戏** | 游戏程序 | 配置存档 | 玩家选择的难度 |

**核心：环境变量是"外部传入的配置"，不是代码内部定义的。**
