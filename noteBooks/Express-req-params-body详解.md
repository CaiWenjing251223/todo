# Express req.params 与 req.body 详解

## 目录
1. [基本概念](#基本概念)
2. [params vs body 对比](#params-vs-body-对比)
3. [RESTful API 设计规范](#restful-api-设计规范)
4. [实际代码示例](#实际代码示例)
5. [常见误区](#常见误区)

---

## 基本概念

在 Express 中，`req.params` 和 `req.body` 是两种完全不同的数据来源：

```typescript
app.put('/api/items/:id', async (req, res) => {
    console.log(req.params.id);   // 来自 URL 路径
    console.log(req.body);        // 来自请求体
});
```

---

## params vs body 对比

### 数据来源

| 属性 | 来源 | 示例 URL | 获取方式 |
|------|------|---------|---------|
| `req.params` | **URL 路径参数** | `/items/abc-123` | 路由定义 `:id` |
| `req.body` | **请求体 (Body)** | `POST /items` | 表单/JSON 提交 |

### 完整请求流程

```
POST /api/items/abc-123
     ↑_____________↑
     URL 路径
           │
           ├── abc-123 → req.params.id
           │
           └── 路由定义 :id

请求头 (Headers):
Content-Type: application/json

请求体 (Body):
{
    "name": "新名字",      → req.body.name
    "completed": true      → req.body.completed
}
```

### 用途对比

| 用途 | 用 params | 用 body | 原因 |
|------|----------|---------|------|
| **标识资源** | ✅ | ❌ | URL 直接表明操作哪个资源 |
| **传递数据** | ❌ | ✅ | Body 可以传复杂对象 |
| **查询条件** | ✅ | ❌ | REST 风格要求 |
| **创建/更新数据** | ❌ | ✅ | Body 适合传表单数据 |

---

## RESTful API 设计规范

### 标准设计模式

```typescript
// 获取所有资源
app.get('/api/items', async (req, res) => {
    const items = await getItems();
    res.json(items);
});

// 获取单个资源（params 传 id）
app.get('/api/items/:id', async (req, res) => {
    const id = req.params.id as string;
    const item = await getItem(id);
    res.json(item);
});

// 创建资源（body 传数据）
app.post('/api/items', async (req, res) => {
    const item = req.body;  // { name: "xxx" }
    const newItem = await storeItem(item);
    res.status(201).json(newItem);
});

// 更新资源（params 传 id + body 传数据）
app.put('/api/items/:id', async (req, res) => {
    const id = req.params.id as string;           // 来自 URL
    const item = req.body as TodoItem;            // 来自 Body
    await updateItem(id, item);
    res.sendStatus(204);
});

// 删除资源（params 传 id）
app.delete('/api/items/:id', async (req, res) => {
    const id = req.params.id as string;
    await removeItem(id);
    res.sendStatus(204);
});
```

### 设计原则

```
┌─────────────────────────────────────────┐
│         RESTful 设计口诀                │
├─────────────────────────────────────────┤
│                                         │
│   URL 定位资源，HTTP 方法定义操作        │
│                                         │
│   GET    /items      → 获取列表         │
│   GET    /items/:id  → 获取单个         │
│   POST   /items      → 创建             │
│   PUT    /items/:id  → 更新（全量）      │
│   PATCH  /items/:id  → 更新（部分）      │
│   DELETE /items/:id  → 删除             │
│                                         │
└─────────────────────────────────────────┘
```

---

## 实际代码示例

### 前端调用示例

```typescript
// 1. 获取单个资源（只用 params）
fetch('/api/items/abc-123')           // id 在 URL 里
    .then(res => res.json());

// 2. 创建资源（只用 body）
fetch('/api/items', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({            // 数据在 body 里
        name: '新待办',
        completed: false
    })
});

// 3. 更新资源（params + body）
fetch('/api/items/abc-123', {         // ← id 在 URL (params)
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({            // ← 数据在 body
        name: '修改后',
        completed: true
    })
});

// 4. 删除资源（只用 params）
fetch('/api/items/abc-123', {
    method: 'DELETE'                  // id 在 URL 里
});
```

### 后端接收示例

```typescript
import express from 'express';
const app = express();

app.use(express.json());  // 解析 JSON body

// 更新接口
app.put('/api/items/:id', async (req, res) => {
    console.log('URL:', req.url);                    // /api/items/abc-123
    console.log('Params:', req.params);              // { id: 'abc-123' }
    console.log('Body:', req.body);                  // { name: 'xxx', completed: true }
    
    const id = req.params.id as string;
    const item = req.body;
    
    await updateItem(id, item);
    res.sendStatus(204);
});
```

---

## 常见误区

### 误区1：把数据放在 params 里传递

```typescript
// ❌ 错误：把表单数据放 URL 里
app.get('/api/items/create/:name/:completed', async (req, res) => {
    // 不好！URL 长度有限，且暴露数据
});

// ✅ 正确：用 body 传递数据
app.post('/api/items', async (req, res) => {
    const { name, completed } = req.body;
    // 更好！数据在 body 里，安全且灵活
});
```

### 误区2：params 类型问题

```typescript
// 问题：req.params.id 类型是 string | string[]
app.put('/api/items/:id', async (req, res) => {
    await updateItem(req.params.id, item);  // ❌ 类型错误！
});

// ✅ 解决：类型断言
await updateItem(req.params.id as string, item);

// ✅ 或：类型守卫
const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
```

### 误区3：忘记解析 body

```typescript
// ❌ 错误：没有 body-parser
app.post('/api/items', (req, res) => {
    console.log(req.body);  // undefined！
});

// ✅ 正确：使用 express.json() 中间件
app.use(express.json());    // 必须在使用路由之前
```

### 误区4：params 和 body 里都有 id

```typescript
// 请求：PUT /api/items/abc-123
// Body: { id: 'xyz-789', name: 'xxx' }

app.put('/api/items/:id', async (req, res) => {
    const urlId = req.params.id;      // 'abc-123'
    const bodyId = req.body.id;       // 'xyz-789'
    
    // ❌ 错误：以 body.id 为准
    await updateItem(bodyId, req.body);
    
    // ✅ 正确：以 URL params.id 为准（更权威）
    await updateItem(urlId, req.body);
});
```

---

## 设计模式：为什么 updateItem 要分开传 id 和 item

```typescript
// 函数定义
export async function updateItem(
    id: string,           // ← params：标识"更新哪一行"
    item: TodoItem        // ← body：标识"更新成什么"
): Promise<void> {
    // ...
}

// 调用
await updateItem(
    req.params.id as string,    // 来自 URL（权威的条件）
    req.body as TodoItem        // 来自 Body（新数据）
);
```

**好处**：
1. **语义清晰**：明确区分"条件"和"数据"
2. **安全可控**：防止 body 里的 id 和 URL 不一致
3. **符合 REST**：URL 定位资源，Body 传递数据

---

## 总结

| 对比项 | req.params | req.body |
|--------|-----------|----------|
| **位置** | URL 路径 | 请求体 |
| **用途** | 标识资源 | 传递数据 |
| **示例** | `/items/:id` | `{ name: "xxx" }` |
| **HTTP 方法** | GET/PUT/PATCH/DELETE | POST/PUT/PATCH |
| **可见性** | 暴露在 URL 中 | 相对隐藏 |
| **大小限制** | 受 URL 长度限制 | 较大（可配置）|

### 一句话

> **`req.params` 来自 URL 路径，用于**标识资源**（如 ID）；`req.body` 来自请求体，用于**传递数据内容**（如表单字段）。**