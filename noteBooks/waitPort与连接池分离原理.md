# 为什么 waitPort 和 createPool 要分开执行

## 问题背景

在 Docker 环境中启动应用时，常常看到类似这样的代码：

```typescript
// 等待 MySQL 服务就绪
await waitPort({
    host: host || 'mysql',
    port: 3306,
    timeout: 10000,
    waitForDns: true,
});

// 创建连接池
pool = mysql.createPool({
    connectionLimit: 5,
    host: host || 'mysql',
    user: user || 'root',
    password: password || 'secret',
    database: database || 'todos',
});
```

**疑问**：为什么需要先 `waitPort`，再 `createPool`？不能一步完成吗？

---

## 两个步骤的不同作用

| 步骤 | 作用 | 是否创建连接 |
|------|------|-------------|
| `waitPort` | **探测** MySQL 服务是否就绪 | ❌ 不创建 |
| `createPool` | **创建** 数据库连接池 | ✅ 创建真实连接 |

---

## Docker 容器的启动问题

### docker-compose.yml 配置

```yaml
services:
  mysql:
    image: mysql:8
    # MySQL 启动需要时间：
    # - 初始化数据目录
    # - 加载配置文件
    # - 启动服务进程
    # - 创建系统表
    
  backend:
    depends_on:
      - mysql
    # depends_on 只保证容器启动顺序
    # 不保证 MySQL 服务已经就绪！
```

### 启动时间线对比

```
❌ 不使用 waitPort（会失败）
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
T+0s    docker-compose up
        │
        ├── mysql 容器启动 ──► 正在初始化...还不能连接
        │                          │
        └── backend 容器启动 ──► 立即执行代码
                                  │
                                  ▼
                              直接 createPool
                                  │
                                  ▼
                              尝试连接 MySQL
                                  │
                                  ❌ Connection refused!
                                  应用崩溃退出
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

✅ 使用 waitPort（成功启动）
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
T+0s    docker-compose up
        │
        ├── mysql 容器启动 ──► 初始化中...
        │                          │
        └── backend 容器启动 ──► 执行 waitPort
                                  │
                                  ├── 每 500ms 尝试连接 3306 端口
                                  ├── T+2s: 连接失败，继续等待
                                  ├── T+4s: 连接失败，继续等待
                                  ├── T+6s: ✅ 端口通了！
                                  │
                                  ▼
                              继续执行 createPool
                                  │
                                  ▼
                              成功创建连接池 ✅
                              应用正常启动
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

---

## waitPort 详解

### 作用

`waitPort` 是一个**端口探测工具**，它会持续尝试连接指定端口，直到成功或超时。

### 配置项

```typescript
await waitPort({
    host: 'mysql',      // 目标主机
    port: 3306,         // 目标端口
    timeout: 10000,     // 最长等待 10 秒
    waitForDns: true,   // 等待 DNS 解析成功（Docker 服务名需要）
    interval: 500,      // 每 500ms 检查一次（默认）
});
```

### 执行结果

| 情况 | 结果 | 后续处理 |
|------|------|----------|
| 端口在超时前通了 | ✅ 正常返回 | 继续执行 createPool |
| 超时了还没通 | ❌ 抛出错误 | 应用启动失败，容器退出 |

---

## createPool 详解

### 作用

真正创建 MySQL 连接池，建立与数据库的**持久连接**。

### 配置

```typescript
pool = mysql.createPool({
    connectionLimit: 5,     // 连接池大小
    host: host || 'mysql',  // 主机（和 waitPort 一致）
    // 注意：这里没有 port 配置，默认就是 3306
    user: user || 'root',
    password: password || 'secret',
    database: database || 'todos',
});
```

### 为什么不写 port？

```typescript
// 省略 port 时，mysql2 驱动默认使用 3306
// 等价于：
port: 3306

// 完整写法（如果需要自定义端口）：
port: parseInt(process.env.MYSQL_PORT || '3306')
```

---

## 类比理解

### 现实生活中的例子

| 场景 | waitPort | createPool |
|------|----------|------------|
 **见朋友** | 敲门问"有人吗？" | 进门坐下聊天 |
 **打电话** | 听拨号音"嘟——" | 开始通话 |
 **网络连接** | Ping 主机看是否在线 | SSH 登录服务器 |

### 数据库连接场景

```
waitPort:
    你 ──► 敲 MySQL 的门: "3306端口在吗？"
    MySQL ──► 回应: "在的！"
    
createPool:
    你 ──► 开门进去，建立 5 条专线（connectionLimit: 5）
    之后所有查询都走这些专线
```

---

## 如果不分离会怎样？

### 情况1：直接 createPool，不 waitPort

```typescript
// 错误做法
async function init() {
    // 假设 MySQL 还没启动
    pool = mysql.createPool({...});
    // 第一次查询时才会真正建立连接
    const result = await pool.query('SELECT 1');
    // ❌ 报错：ECONNREFUSED
}
```

**问题**：
- 连接池创建时不会立即连接（懒加载）
- 第一次查询时才尝试连接，此时可能 MySQL 还没就绪
- 应用启动阶段就报错，用户体验差

### 情况2：只 waitPort，不 createPool

```typescript
// 错误做法
await waitPort({ host: 'mysql', port: 3306 });
// 然后没有 createPool...

// 后面查询时
await pool.query('SELECT * FROM users');
// ❌ 报错：pool is not defined
```

---

## 完整启动流程图

```
┌─────────────────────────────────────────────────────────────┐
│                     应用启动流程                              │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  1. 读取环境变量                                             │
│     ├── MYSQL_HOST = 'mysql'                                │
│     ├── MYSQL_USER = 'root'                                 │
│     └── ...                                                 │
│                                                             │
│  2. waitPort 等待 MySQL 就绪                                 │
│     ├── 尝试连接 mysql:3306                                 │
│     ├── 失败 ──► 等待 500ms ──► 重试                        │
│     └── 成功 ──► 继续下一步                                  │
│                                                             │
│  3. 创建连接池                                               │
│     └── mysql.createPool({ host: 'mysql', ... })            │
│                                                             │
│  4. 初始化数据库表结构                                        │
│     └── CREATE TABLE IF NOT EXISTS ...                      │
│                                                             │
│  5. 启动 HTTP 服务器                                         │
│     └── app.listen(3000)                                    │
│                                                             │
│  ✅ 应用就绪，开始接受请求                                     │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## 总结

| 对比项 | waitPort | createPool |
|--------|----------|------------|
| **作用** | 探测服务是否就绪 | 建立数据库连接池 |
| **时机** | 应用启动时执行一次 | 应用生命周期内持续存在 |
| **是否建立真实连接** | ❌ 否，只探测端口 | ✅ 是，建立 TCP 连接 |
| **失败后果** | 应用启动失败 | 运行时查询失败 |
| **必要性** | 解决 Docker 启动顺序问题 | 提供数据库操作能力 |

### 核心要点

> **waitPort** 是"敲门看人在不在"，
> **createPool** 是"进门建立长期关系"。

两者缺一不可：
- 没有 `waitPort`，可能连接到还没启动的服务
- 没有 `createPool`，就没有实际的数据库操作能力

---

## 相关代码参考

### 实际项目中的写法

```typescript
// src/persistence/mysql.ts
import waitPort from 'wait-port';
import mysql from 'mysql2';

let pool: mysql.Pool;

export async function init(): Promise<void> {
    // 步骤1：等待服务就绪
    await waitPort({
        host: host || 'mysql',
        port: 3306,
        timeout: 10000,
        waitForDns: true,
    });

    // 步骤2：创建连接池
    pool = mysql.createPool({
        connectionLimit: 5,
        host: host || 'mysql',
        user: user || 'root',
        password: password || 'secret',
        database: database || 'todos',
        charset: 'utf8mb4',
    });
}
```

---

## 扩展知识

### Docker Compose 的健康检查

除了代码中 waitPort，还可以在 docker-compose 中配置健康检查：

```yaml
services:
  mysql:
    image: mysql:8
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost"]
      interval: 5s
      timeout: 3s
      retries: 5
      
  backend:
    depends_on:
      mysql:
        condition: service_healthy  # 等 MySQL 健康后才启动
```

但即使这样，代码中的 `waitPort` 仍然是**最佳实践**，因为：
- 不依赖 Docker 特定功能
- 本地开发也能正常工作
- 更明确的错误提示