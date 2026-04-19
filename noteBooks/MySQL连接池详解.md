# MySQL 连接池详解

## 目录
1. [什么是连接池](#什么是连接池)
2. [为什么要用连接池](#为什么要用连接池)
3. [连接池 vs 单连接对比](#连接池-vs-单连接对比)
4. [连接池的工作原理](#连接池的工作原理)
5. [配置详解](#配置详解)
6. [最佳实践](#最佳实践)
7. [常见问题](#常见问题)

---

## 什么是连接池

**连接池（Connection Pool）** 是数据库连接的"缓存池"。

应用在启动时预先创建一组数据库连接，放入"池"中管理。当有查询请求时，从池中取出连接使用，用完归还，而不是每次都新建和关闭连接。

```
┌─────────────────────────────────────────┐
│              你的应用                     │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐   │
│  │ 请求A   │ │ 请求B   │ │ 请求C   │   │
│  └────┬────┘ └────┬────┘ └────┬────┘   │
│       └───────────┼───────────┘        │
│                   ▼                    │
│            ┌─────────────┐             │
│            │  连接池 (Pool) │           │
│            │  ┌─┐ ┌─┐ ┌─┐ │           │
│            │  │①│ │②│ │③│ │ ← 预创建的连接   │
│            │  └─┘ └─┘ └─┘ │           │
│            └──────┬────────┘           │
│                   │                    │
│       ┌───────────┼───────────┐        │
│       ▼           ▼           ▼        │
│     ┌───┐       ┌───┐       ┌───┐     │
│     │TCP│◄─────►│TCP│◄─────►│TCP│     │
│     └───┘       └───┘       └───┘     │
│       │           │           │        │
│       └───────────┼───────────┘        │
│                   ▼                    │
│            ┌─────────────┐             │
│            │   MySQL 数据库 │           │
│            └─────────────┘             │
└─────────────────────────────────────────┘
```

---

## 为什么要用连接池

### 创建连接的开销有多大？

```
没有连接池时，每个请求都要：
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
1. TCP 三次握手              ~30ms
2. MySQL 协议握手            ~20ms  
3. 发送 SQL 并接收结果        ~10ms
4. TCP 四次挥手关闭连接       ~30ms
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
总计：约 90ms 花在连接上，真正的查询只有 10ms！

使用连接池时：
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
1. 从池中获取已有连接         ~1ms
2. 发送 SQL 并接收结果        ~10ms
3. 归还连接回池中             ~1ms
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
总计：约 12ms，性能提升 7.5 倍！
```

### 核心优势

| 优势 | 说明 |
|------|------|
| **性能提升** | 避免频繁创建/销毁连接的 TCP 开销 |
| **并发支持** | 多个请求同时使用不同连接并行处理 |
| **资源控制** | 限制最大连接数，防止数据库过载 |
| **连接复用** | 同一连接可被多次使用，减少资源浪费 |

---

## 连接池 vs 单连接对比

### ❌ 不使用连接池（错误示范）

```typescript
import mysql from 'mysql2';

// 每个请求都新建连接
app.get('/users', async (req, res) => {
    const connection = mysql.createConnection({...}); // 新建连接
    
    connection.query('SELECT * FROM users', (err, rows) => {
        res.json(rows);
        connection.end(); // 用完关闭
    });
});
// 问题：并发100个请求 = 创建100个连接，数据库崩溃！
```

### ✅ 使用连接池

```typescript
import mysql from 'mysql2';

// 应用启动时创建一次
const pool = mysql.createPool({
    connectionLimit: 5,
    host: 'localhost',
    user: 'root',
    password: 'secret',
    database: 'todos',
});

// 所有请求共享连接池
app.get('/users', async (req, res) => {
    pool.query('SELECT * FROM users', (err, rows) => {
        res.json(rows);
        // 连接自动归还池中，不关闭！
    });
});
// 优势：并发100个请求，最多只用5个连接，排队复用
```

### 对比总结

| 对比项 | 单连接 | 连接池 |
|--------|--------|--------|
| **100个并发请求** | 创建100个连接，数据库可能崩溃 | 只用5个连接，排队复用 |
| **连接创建开销** | 每次查询 ~90ms | 首次 ~90ms，后续 ~2ms |
| **并发处理能力** | 串行，极慢 | 并行（限流），快 |
| **代码复杂度** | 每次手动创建关闭 | 自动管理 |

---

## 连接池的工作原理

### 工作流程

```
时间线：请求1 ──► 请求2 ──► 请求3 ──► 请求4 ──► 请求5 ──► 请求6
        ↓        ↓        ↓        ↓        ↓        ↓
状态:   [Conn1]  [Conn1]  [Conn2]  [Conn3]  [Conn4]  [Conn5]
        被占用   归还     被占用   被占用   被占用   被占用
        
        [Conn2]  [Conn2]  [Conn3]  [Conn4]  [Conn5]  (等待)
        空闲     被占用   被占用   被占用   被占用   请求6排队
        
        [Conn3]  ...
        空闲
        
        [Conn4]
        空闲
        
        [Conn5]
        空闲
─────────────────────────────────────────────────────────────
说明：前5个请求直接拿到连接，请求6需要等待前面某个连接归还
```

### 连接生命周期

```
创建连接池
    │
    ▼
预创建 connectionLimit 个连接
    │
    ▼
请求来了 ──► 获取空闲连接 ──► 执行 SQL ──► 归还连接
                │                              │
                └──────── 连接不关闭 ────────────┘
                
应用关闭 ──► 调用 pool.end() ──► 关闭所有连接
```

---

## 配置详解

### 基础配置

```typescript
import mysql from 'mysql2';

const pool = mysql.createPool({
    // 核心配置
    connectionLimit: 5,      // 最大连接数（默认 10）
    host: 'localhost',       // 数据库地址
    port: 3306,             // 端口（默认 3306）
    user: 'root',           // 用户名
    password: 'secret',     // 密码
    database: 'todos',      // 数据库名
    
    // 连接配置
    charset: 'utf8mb4',     // 字符集
    connectTimeout: 10000,  // 连接超时（ms）
    acquireTimeout: 60000,  // 获取连接超时（ms）
    
    // 队列配置
    queueLimit: 0,          // 排队最大数量（0=无限）
    waitForConnections: true,  // 连接满了是否等待
});
```

### 配置项详解

| 配置项 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| `connectionLimit` | number | 10 | 连接池最大连接数 |
| `queueLimit` | number | 0 | 等待队列最大长度，0表示无限制 |
| `waitForConnections` | boolean | true | true=排队等待，false=立即报错 |
| `acquireTimeout` | number | 60000 | 获取连接的超时时间（毫秒）|
| `connectTimeout` | number | 10000 | 建立连接的超时时间（毫秒）|
| `charset` | string | 'UTF8_GENERAL_CI' | 连接字符集 |
| `multipleStatements` | boolean | false | 是否允许执行多条SQL（有注入风险）|

### connectionLimit 设置建议

| 场景 | 建议值 | 说明 |
|------|--------|------|
| 本地开发 | 5-10 | 资源有限，够用就行 |
| 小型应用 | 10-20 | 低并发，轻量级应用 |
| 中型应用 | 20-50 | 需要监控连接使用率 |
| 大型应用 | 50-100+ | 配合读写分离、分库分表 |

### 计算公式

```
连接数 = (CPU 核心数 × 2) + 有效磁盘数

示例：
- 服务器：4核，1块SSD
- 建议连接数 = (4 × 2) + 1 = 9
```

---

## 最佳实践

### 1. 全局单例模式

```typescript
// db.ts
import mysql from 'mysql2';

// 整个应用只创建一个连接池
const pool = mysql.createPool({
    connectionLimit: 10,
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
});

export default pool;
```

### 2. Promise 封装

```typescript
// 将回调转为 Promise
export function query(sql: string, values?: any[]): Promise<any> {
    return new Promise((resolve, reject) => {
        pool.query(sql, values, (err, results) => {
            if (err) reject(err);
            else resolve(results);
        });
    });
}

// 使用
const rows = await query('SELECT * FROM users WHERE id = ?', [userId]);
```

### 3. 使用 mysql2/promise（推荐）

```typescript
import mysql from 'mysql2/promise';

const pool = mysql.createPool({
    connectionLimit: 10,
    host: 'localhost',
    user: 'root',
    database: 'test',
});

// 直接支持 async/await
const [rows] = await pool.execute('SELECT * FROM users WHERE id = ?', [userId]);
```

### 4. 事务处理

```typescript
// 事务必须使用同一个连接
async function transferMoney(fromId: string, toId: string, amount: number) {
    const connection = await pool.getConnection();
    
    try {
        await connection.beginTransaction();
        
        await connection.execute(
            'UPDATE accounts SET balance = balance - ? WHERE id = ?',
            [amount, fromId]
        );
        
        await connection.execute(
            'UPDATE accounts SET balance = balance + ? WHERE id = ?',
            [amount, toId]
        );
        
        await connection.commit();
    } catch (err) {
        await connection.rollback();
        throw err;
    } finally {
        connection.release(); // 必须归还连接！
    }
}
```

### 5. 应用关闭时释放连接

```typescript
// 优雅关闭
process.on('SIGTERM', async () => {
    console.log('正在关闭连接池...');
    await pool.end();
    console.log('连接池已关闭');
    process.exit(0);
});
```

---

## 常见问题

### Q1: 连接会过期吗？

**会。** MySQL 有 `wait_timeout` 配置（默认 8 小时），超时未使用的连接会被服务器关闭。连接池会自动检测并重新创建连接，无需手动处理。

```typescript
// 如果想主动设置连接超时
const pool = mysql.createPool({
    connectionLimit: 10,
    // 启用连接测试（部分驱动支持）
    testOnBorrow: true,
    // 或定期执行保活查询
});
```

### Q2: 连接池满了会怎样？

```typescript
const pool = mysql.createPool({
    connectionLimit: 5,
    queueLimit: 0,           // 0 = 无限排队
    waitForConnections: true, // true = 等待
});

// 第6个请求会：排队等待，直到有连接可用
```

如果设置 `waitForConnections: false`：
```typescript
// 第6个请求会立即报错：
// Error: No connections available.
```

### Q3: 如何监控连接池状态？

```typescript
// 定期打印连接池状态
setInterval(() => {
    console.log({
        总连接数: pool._allConnections?.length || 0,
        空闲连接: pool._freeConnections?.length || 0,
        正在获取: pool._acquiringConnections?.length || 0,
        等待队列: pool._connectionQueue?.length || 0,
    });
}, 5000);

// 如果等待队列经常 > 0，说明连接数不够，需要调大 connectionLimit
```

### Q4: 连接泄露怎么办？

**现象**：连接数持续增长，最终耗尽。

**原因**：获取连接后没有调用 `release()`。

**解决**：
```typescript
// ❌ 错误：可能忘记 release
try {
    const conn = await pool.getConnection();
    const result = await conn.query('...');
    // 如果这里抛出异常，就不会执行 release！
    conn.release();
} catch (e) {
    // ...
}

// ✅ 正确：用 finally 确保释放
const conn = await pool.getConnection();
try {
    const result = await conn.query('...');
    return result;
} finally {
    conn.release(); // 无论成功失败都会执行
}
```

### Q5: 动态表名/列名怎么处理？

**注意**：`?` 占位符只能用于**值**，不能用于表名、列名。

```typescript
// ❌ 错误：不能用 ? 占位表名
await pool.execute('SELECT * FROM ? WHERE id = ?', ['users', id]);

// ✅ 正确：表名需要白名单校验后拼接
const allowedTables = ['users', 'orders', 'products'];
if (!allowedTables.includes(tableName)) {
    throw new Error('非法表名');
}
const [rows] = await pool.execute(
    `SELECT * FROM \`${tableName}\` WHERE id = ?`, 
    [id]
);
```

---

## 总结

| 要点 | 说明 |
|------|------|
| **什么是连接池** | 预创建的数据库连接缓存 |
| **核心优势** | 性能提升、并发支持、资源控制 |
| **关键配置** | `connectionLimit` 控制最大连接数 |
| **使用方式** | `pool.query()` / `pool.execute()` |
| **事务注意** | 必须用 `getConnection()` 固定一个连接 |
| **黄金法则** | 应用生命周期内只创建一个池，所有查询共用 |

---

## 参考资料

- [mysql2 文档](https://github.com/sidorares/node-mysql2)
- [Node.js MySQL 连接池原理](https://sidorares.github.io/node-mysql2/docs/documentation/connection-pools)