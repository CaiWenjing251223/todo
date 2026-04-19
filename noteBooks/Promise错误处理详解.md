# Promise 错误处理详解

## 目录
1. [reject(err) 能显示错误信息吗](#rejecterr-能显示错误信息吗)
2. [async 函数的错误处理策略](#async-函数的错误处理策略)
3. [分层处理最佳实践](#分层处理最佳实践)

---

## reject(err) 能显示错误信息吗

### 直接回答

**不能。** `reject(err)` 本身不会显示/打印任何错误信息，它只是**传递**错误给调用方。

### reject 做了什么

```typescript
if (err) return reject(err);
//         ↑     ↑
//         │     └── 把 err 传给 Promise，状态变为 rejected
//         └── return 是为了停止继续执行后面的代码
```

**reject 的作用**：
1. 将 Promise 状态从 `pending` → `rejected`
2. 把 `err` 作为"失败原因"保存起来
3. **不会**自动打印或显示任何东西

### 错误信息在哪里显示

#### 方式1：调用方用 try/catch

```typescript
async function init() {
    try {
        await teardown();  // 如果 reject 了，会抛出到这里
    } catch (err) {
        // 【在这里显示错误】
        console.error('数据库关闭失败：', err.message);
        // 或者：alert(err.message);
        // 或者：res.status(500).json({ error: err.message });
    }
}
```

#### 方式2：调用方用 .catch()

```typescript
teardown().catch(err => {
    // 【在这里显示错误】
    console.error('出错了：', err);
});
```

### 如果不处理会怎样

```typescript
// 调用方不处理错误
await teardown();  // reject 了但没人 catch

// Node.js 会提示：
// UnhandledPromiseRejectionWarning: Error: ...
// 未处理的 Promise 拒绝

// 最终可能导致程序崩溃！
```

### 总结

| 操作 | 是否显示错误 | 作用 |
|------|-------------|------|
| `reject(err)` | ❌ 否 | 标记 Promise 为失败，保存错误对象 |
| `console.error(err)` | ✅ 是 | 打印错误到控制台 |
| `throw err` | ❌ 否 | 抛出错误，等待 catch |

> **结论**：`reject(err)` 只是"报告错误"，真正"显示错误"需要调用方用 `console.error`、弹窗、或返回给客户端。

---

## async 函数的错误处理策略

### 直接回答

**不是每个 async 函数都需要 try-catch**，但**错误必须有地方被处理**。

### 错误处理分层

```
┌─────────────────────────────────────────┐
│  第3层：API 路由层（必须有 try-catch）    │
│  这是最后一道防线，不处理程序会崩溃        │
├─────────────────────────────────────────┤
│  第2层：业务逻辑层（可选）                │
│  可以处理已知错误，或继续抛出给上层         │
├─────────────────────────────────────────┤
│  第1层：数据库/底层操作（可选）            │
│  通常直接抛出，让上层决定如何处理           │
└─────────────────────────────────────────┘
```

---

## 分层处理最佳实践

### 第1层：底层函数（直接抛出）

底层工具函数通常不需要 try-catch，让调用方决定如何处理。

```typescript
// persistence/mysql.ts
export async function getItem(id: string): Promise<TodoItem | undefined> {
    // 没有 try-catch，出错直接 reject
    // 原因：底层不知道业务场景，无法决定如何处理
    const [rows] = await pool.execute(
        'SELECT * FROM todo_items WHERE id = ?', 
        [id]
    );
    return rows[0];
}

export async function storeItem(item: TodoItem): Promise<void> {
    // 直接抛出，不处理
    await pool.execute(
        'INSERT INTO todo_items (id, name, completed) VALUES (?, ?, ?)',
        [item.id, item.name, item.completed ? 1 : 0]
    );
}
```

**特点**：
- 简单直接
- 不吞掉错误
- 让上层有完整的错误信息

---

### 第2层：业务逻辑（处理或抛出）

业务逻辑层有**三种处理模式**，根据场景选择：

#### 模式1：不处理（直接抛出）

```typescript
// 没有 try-catch，错误直接向上抛
export async function getItem(id: string) {
    const [rows] = await pool.execute('SELECT * FROM items WHERE id = ?', [id]);
    return rows[0];
}
```

**适用**：不需要特殊处理，让上层决定

---

#### 模式2：处理特定错误，其他抛出（try-catch-if-throw/return）

```typescript
// 场景1：降级处理（用缓存兜底）
export async function getUserWithFallback(userId: string) {
    try {
        return await getItem(userId);
    } catch (err: any) {
        // 【Q: 这是什么模式？】
        // 【A: 条件处理：只处理已知错误，其他继续抛】
        if (err.code === 'ECONNREFUSED') {
            console.warn('数据库连接失败，使用缓存数据');
            return getFromCache(userId);  // 降级返回
        }
        // 【Q: 为什么这里用 throw err 而不是 throw new Error()？】
        // 【A: throw err = 原封不动抛出原错误，保持完整错误信息】
        // 【A: 因为我不知道怎么处理（如 SQL 语法错误），让上层决定】
        // 【对比 throw new Error() = 创建新错误，会丢失原错误堆栈】
        throw err;
    }
}

// 场景2：转换错误类型
export async function createTodo(item: TodoItem) {
    try {
        await storeItem(item);
    } catch (err: any) {
        if (err.code === 'ER_DUP_ENTRY') {
            // 【Q: 为什么这里用 throw new Error()？】
            // 【A: 原错误是技术术语（Duplicate entry...），用户看不懂】
            // 【A: 创建新错误，改成大白话，让用户明白发生了什么】
            // 【注意：这样会丢失原错误的堆栈信息，但可以包装原错误：
            //   throw new Error('待办事项已存在', { cause: err })】
            throw new Error('待办事项已存在');
        }
        // 【Q: 为什么这里又用 throw err？】
        // 【A: 其他错误我不知道怎么处理，原样抛出给上层】
        throw err;
    }
}
```

**特点**：
- 能处理的就处理（降级或转换）
- 不能处理的就 `throw` 继续上报
- 最常见的中间层模式

---

**`throw err` vs `throw new Error()` 对比**：

| 写法 | 作用 | 使用场景 | 错误信息 |
|------|------|---------|---------|
| `throw err` | 原封不动抛出**原错误** | 不知道怎么处理，让上层决定 | 保持原样，包含完整堆栈 |
| `throw new Error('...')` | 抛出**新错误**（替换原错误）| 要改写错误信息，让用户看懂 | 新消息，原堆栈可能丢失 |

**一句话**：
- `throw err` = "这事我搞不定，原样上报"
- `throw new Error()` = "这事我知道，但我要换个说法告诉上面"

---

#### 模式3：全部转换（try-catch-throw）

```typescript
// 场景：记录日志后继续抛出
export async function deleteTodo(id: string) {
    try {
        await removeItem(id);
    } catch (err) {
        // 【记录详细错误，但继续抛出让上层处理响应】
        logger.error('删除待办失败', { id, error: err });
        throw err;
    }
}

// 或统一包装错误
export async function createUser(email: string) {
    try {
        await db.insert('users', { email });
    } catch (err: any) {
        // 【不管什么错误，都转换成业务错误】
        throw new Error('用户创建失败：' + err.message);
    }
}
```

**特点**：
- 需要统一错误格式
- 或记录日志后再抛出

---

#### 三种模式对比

| 模式 | 代码结构 | 使用场景 |
|------|---------|---------|
| **直接抛出** | 无 try-catch | 底层工具函数 |
| **条件处理** | try-catch-if-throw/return | 只处理特定错误（最常用）|
| **全部转换** | try-catch-throw | 需要统一错误格式 |

**注意**：不是固定的 `try-catch-if-throw`，而是根据业务需要灵活选择。

---

### 第3层：API 路由（必须处理）

API 层是最后一道防线，**必须有 try-catch**，否则未处理的错误会导致服务器崩溃或客户端无响应。

```typescript
// routes/items.ts

// ✅ 正确：有 try-catch
app.get('/api/items/:id', async (req, res) => {
    try {
        const item = await getItem(req.params.id);
        if (!item) {
            return res.status(404).json({ error: '待办事项不存在' });
        }
        res.json(item);
    } catch (err) {
        // 必须在这里处理！
        console.error('查询待办失败：', err);
        res.status(500).json({ error: '服务器内部错误' });
    }
});

// ✅ 正确：有 try-catch
app.post('/api/items', async (req, res) => {
    try {
        const item: TodoItem = {
            id: uuid(),
            name: req.body.name,
            completed: false,
        };
        await storeItem(item);
        res.status(201).json(item);
    } catch (err) {
        console.error('创建待办失败：', err);
        res.status(500).json({ error: '创建失败' });
    }
});

// ❌ 错误：没有 try-catch
app.delete('/api/items/:id', async (req, res) => {
    // 如果 removeItem 报错，服务器会崩溃！
    await removeItem(req.params.id);
    res.sendStatus(204);
});
```

**特点**：
- **必须有 try-catch**
- 返回合适的 HTTP 状态码
- 给客户端友好的错误信息（不要暴露内部细节）
- 记录详细错误日志（供开发者排查）

---

## 错误处理决策树

```
在 async 函数中遇到错误：
    │
    ├── 是底层工具函数？
    │       └── 直接抛出（让上层处理）
    │
    ├── 是业务逻辑？
    │       │
    │       ├── 能降级处理？（如用缓存）
    │       │       └── try-catch + 降级返回
    │       │
    │       ├── 需要转换错误？
    │       │       └── try-catch + throw 新错误
    │       │
    │       └── 其他情况
    │               └── 直接抛出
    │
    └── 是 API 路由？
            └── 必须有 try-catch，返回错误响应
```

---

## 全局错误兜底

即使每层都有处理，也建议设置全局兜底：

```typescript
// 全局未处理的 Promise 拒绝
process.on('unhandledRejection', (err) => {
    console.error('未处理的 Promise 错误：', err);
    // 可以在这里记录日志、发送告警
});

// Express 全局错误处理中间件
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    console.error('全局错误：', err);
    res.status(500).json({ error: '服务器内部错误' });
});
```

---

## 总结

| 层级 | 是否必须 try-catch | 处理方式 |
|------|-------------------|---------|
| 底层工具函数 | ❌ 否 | 直接抛出 |
| 业务逻辑层 | ⚠️ 视情况 | 处理已知错误，其他抛出 |
| API 路由层 | ✅ 必须 | try-catch + 返回错误响应 |

### 黄金法则

> 1. **底层直接抛，上层决定如何处理**
> 2. **API 层必须有 try-catch，否则程序会崩溃**
> 3. **错误最终必须有地方被 catch**
> 4. **不要吞掉错误**（catch 后至少要记录日志）

---

## 代码示例对比

### ❌ 错误处理反模式

```typescript
// 反模式1：吞掉所有错误
async function getData() {
    try {
        return await fetchData();
    } catch (e) {
        // 什么都不做！错误消失了！
    }
}

// 反模式2：最外层不处理
app.get('/data', async (req, res) => {
    const data = await getData();  // 如果报错，服务器崩溃！
    res.json(data);
});
```

### ✅ 正确处理模式

```typescript
// 模式1：底层直接抛出
async function fetchData() {
    const res = await fetch('/api/data');
    if (!res.ok) throw new Error('请求失败');
    return res.json();
}

// 模式2：API 层必须处理
app.get('/data', async (req, res) => {
    try {
        const data = await fetchData();
        res.json(data);
    } catch (err) {
        console.error('获取数据失败：', err);
        res.status(500).json({ error: '获取数据失败' });
    }
});
```