# JSON 与 JavaScript 对象的区别

## 疑问：解析中间件是把 JSON 转成对象，但 JSON 本来不就是 JavaScript 对象吗？

**答案：不是！JSON 是字符串，JavaScript 对象是内存中的数据，两者完全不一样。**

---

## 1. 核心区别

| 对比项 | JSON | JavaScript 对象 |
|--------|------|-----------------|
| **本质** | 字符串（文本格式） | 内存中的数据结构 |
| **格式** | `'{"name": "张三"}'` | `{name: "张三"}` |
| **属性名** | 必须用双引号包裹 | 可以不加引号 |
| **访问属性** | ❌ 不能直接用点号访问 | ✅ 可以用 `obj.name` 访问 |
| **网络传输** | ✅ 可以传输（纯文本） | ❌ 不能直接传输 |

---

## 2. 为什么需要解析

### 请求到达后端时的状态

**解析前（JSON 字符串）：**

```javascript
// HTTP 请求体是字符串（JSON 格式）
req.body = '{"name": "买牛奶", "completed": false}'

// 尝试访问属性
req.body.name  // ❌ undefined
// 因为 req.body 是字符串，字符串没有 name 属性
```

**解析后（JavaScript 对象）：**

```javascript
// express.json() 解析后：变成对象
req.body = {name: "买牛奶", completed: false}

// 可以正常访问属性
req.body.name       // ✅ "买牛奶"
req.body.completed  // ✅ false
```

---

## 3. 完整流程图

```
前端代码（JavaScript 对象）
        ↓
   {name: "买牛奶"}
        ↓
   JSON.stringify()        ← 序列化：对象 → 字符串
        ↓
   '{"name":"买牛奶"}'      ← JSON 字符串
        ↓
   网络传输（HTTP 请求体）
        ↓
   后端接收 req.body       ← 初始是字符串
        ↓
   express.json() 中间件   ← 解析：字符串 → 对象
        ↓
   req.body = {name: "买牛奶"}  ← JavaScript 对象（可用）
```

---

## 4. 代码示例对比

### JSON 字符串的特征

```javascript
// JSON 是带引号的字符串
const jsonString = '{"name": "买牛奶", "completed": false}';

// 类型是 string
typeof jsonString  // "string"

// 不能用点号访问属性
jsonString.name    // undefined ❌

// 要访问需要解析
const obj = JSON.parse(jsonString);
obj.name           // "买牛奶" ✅
```

### JavaScript 对象的特征

```javascript
// JavaScript 对象是内存中的数据
const obj = {name: "买牛奶", completed: false};

// 类型是 object
typeof obj  // "object"

// 可以直接访问属性
obj.name       // "买牛奶" ✅
obj.completed  // false ✅

// 转成 JSON 字符串
const json = JSON.stringify(obj);
// '{"name":"买牛奶","completed":false}'
```

---

## 5. 关键方法

| 方法 | 作用 | 方向 |
|------|------|------|
| `JSON.stringify(obj)` | 把 JavaScript 对象转成 JSON 字符串 | 对象 → 字符串 |
| `JSON.parse(json)` | 把 JSON 字符串转成 JavaScript 对象 | 字符串 → 对象 |

### 实际应用

**前端发送数据：**

```typescript
// 前端发送 POST 请求
const data = {name: "买牛奶", completed: false};  // JavaScript 对象

fetch('/api/items', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(data)  // ← 转成 JSON 字符串再发送
});
```

**后端接收数据：**

```typescript
// 后端接收请求
app.post('/api/items', (req, res) => {
    // 如果没有 express.json() 中间件
    req.body  // '{"name":"买牛奶"}'  ← 字符串 ❌
    
    // 有了 express.json() 中间件
    req.body  // {name: "买牛奶"}  ← 对象 ✅
});
```

---

## 6. 常见错误

### 错误 1：把 JSON 当对象用

```javascript
const json = '{"name": "张三"}';
console.log(json.name);  // ❌ undefined

// 正确做法：先解析
const obj = JSON.parse(json);
console.log(obj.name);   // ✅ "张三"
```

### 错误 2：后端忘记加解析中间件

```javascript
// ❌ 错误：没有 express.json()
app.post('/api/items', (req, res) => {
    console.log(req.body.name);  // undefined
});

// ✅ 正确：加上中间件
app.use(express.json());
app.post('/api/items', (req, res) => {
    console.log(req.body.name);  // 正常访问
});
```

---

## 7. 一句话总结

> **网络传的是 JSON 字符串，代码里用的是 JavaScript 对象，中间需要 `express.json()` 或 `JSON.parse()` 来转换。**

---

## 8. 类比理解

| 类比 | JSON | JavaScript 对象 |
|------|------|-----------------|
| **信件** | 信封上的文字（可邮寄） | 信封里的物品（可使用） |
| **包裹** | 快递单号（可查询） | 包裹里的东西（可使用） |
| **建筑** | 建筑图纸（可传输） | 建好的房子（可居住） |

**JSON 是图纸，JavaScript 对象是房子。**
