# HTTP 数据传输与 JSON 解析详解

## 疑问：为什么要用 `response.json()`？数据在传输时是字符串形式吗？

**答案：是的，HTTP 传输的数据都是字符串（文本）形式。**

---

## 1. 数据传输过程

```
backend 返回数据
        ↓
    { id: 1, name: "买牛奶" }  ← JavaScript 对象（代码中使用）
        ↓
    序列化成 JSON 字符串 '{"id":1,"name":"买牛奶"}'  ← HTTP 传输的是这个
        ↓
    通过网络发送到浏览器（二进制 → 文本）
        ↓
    response.json() 解析字符串
        ↓
    变回 JavaScript 对象 { id: 1, name: "买牛奶" }（代码中使用）
```

---

## 2. 为什么要用 `response.json()`

### 对比两种方法

| 方法 | 作用 | 返回类型 | 使用场景 |
|------|------|---------|---------|
| `response.text()` | 当纯文本读取 | `string`（字符串）| HTML、纯文本 |
| `response.json()` | **解析 JSON 字符串为对象** | `object`（对象/数组）| API 返回的 JSON 数据 |

### 不使用 `json()` 会怎样

```typescript
const text = await response.text();
console.log(text);        // '{"id":1,"name":"买牛奶"}' ← 字符串
console.log(text.id);     // undefined ❌ 字符串没有 id 属性
console.log(text.name);   // undefined ❌ 字符串没有 name 属性
```

**问题：** 拿到的是 JSON 格式的字符串，不是对象，无法直接访问属性。

### 使用 `json()` 后

```typescript
const data: Item[] = await response.json();
console.log(data);        // [{ id: 1, name: "买牛奶" }] ← 对象数组
console.log(data[0].name); // "买牛奶" ✅ 可以正常访问属性
```

**好处：** 字符串被解析成 JavaScript 对象/数组，可以像正常代码一样使用。

---

## 3. 什么是 JSON

**JSON（JavaScript Object Notation）** 是一种轻量级的数据交换格式。

### 特点

| 特性 | 说明 |
|------|------|
| **纯文本** | 本质是字符串，任何语言都能读取 |
| **跨语言** | Java、Python、Go 等都有 JSON 解析库 |
| **轻量级** | 比 XML 更简洁，传输效率高 |
| **自描述** | 人类可读，结构清晰 |

### JavaScript 对象 vs JSON 字符串

**JavaScript 对象（代码里用）：**
```javascript
const obj = {
  id: 1,
  name: "买牛奶",
  done: false
};
// 可以直接访问属性
console.log(obj.name);  // "买牛奶"
```

**JSON 字符串（传输时用）：**
```json
'{"id":1,"name":"买牛奶","done":false}'
// 这是一个字符串！不能直接访问属性
```

### 注意区别

| 区别 | JavaScript 对象 | JSON 字符串 |
|------|----------------|-------------|
| **键名** | 可以不加引号 `{name: "xxx"}` | **必须加双引号** `{"name":"xxx"}` |
| **引号** | 单引号/双引号都行 | **只能用双引号** |
| **尾部逗号** | 允许 `{a: 1,}` | **不允许** `{"a":1,}` |
| **注释** | 可以 `// 注释` | **不允许** |
| **函数** | 可以包含函数 | **不能包含** |

---

## 4. 完整流程示例

### Backend（Node.js）发送数据

```javascript
// backend/index.js
app.get('/api/items', (req, res) => {
  const items = [
    { id: 1, name: '买牛奶', done: false },
    { id: 2, name: '写作业', done: true }
  ];

  // res.json() 会自动把对象转成 JSON 字符串
  res.json(items);

  // 实际发送的是: '[{"id":1,"name":"买牛奶"...}]'
});
```

### 网络传输（HTTP 报文）

```http
HTTP/1.1 200 OK
Content-Type: application/json
Content-Length: 84

[{"id":1,"name":"买牛奶","done":false},{"id":2,"name":"写作业","done":true}]
```

**注意：** 报文体是纯文本字符串！

### Frontend（React）接收并解析

```typescript
// client/src/components/TodoListCard.tsx
const response = await fetch('/api/items');

// response 是 Response 对象，body 还没读取
console.log(response);  // Response {status: 200, ...}

// 读取 body 并解析 JSON
const data: Item[] = await response.json();
// 解析后: [{ id: 1, name: "买牛奶", done: false }, ...]

// 现在可以正常使用
setItems(data);
```

---

## 5. 常见错误

### 错误 1：忘记 await

```typescript
// ❌ 错误
const data = response.json();  // 忘记 await
console.log(data);             // Promise {<pending>}
console.log(data[0]);          // undefined

// ✅ 正确
const data = await response.json();
console.log(data[0]);          // { id: 1, name: "..." }
```

### 错误 2：重复读取 body

```typescript
const response = await fetch('/api/items');

await response.json();  // ✅ 第一次读取
await response.json();  // ❌ 错误！body 只能读一次
// TypeError: Failed to execute 'json' on 'Response': body stream already read
```

### 错误 3：服务器返回的不是 JSON

```typescript
// 如果服务器返回 HTML 错误页面
const response = await fetch('/api/items');  // 404 Not Found
const data = await response.json();          // ❌ 报错！
// SyntaxError: Unexpected token '<', "<!DOCTYPE "...
```

**应该先检查状态：**
```typescript
if (!response.ok) {
  throw new Error(`HTTP error! status: ${response.status}`);
}
const data = await response.json();
```

---

## 6. 其他解析方法

| 方法 | 用途 | 示例 |
|------|------|------|
| `response.text()` | 获取纯文本 | HTML 页面、纯文本响应 |
| `response.json()` | 解析 JSON | API 数据 |
| `response.blob()` | 获取二进制大对象 | 图片、文件下载 |
| `response.arrayBuffer()` | 获取原始二进制 | 音频、视频、二进制数据 |
| `response.formData()` | 获取表单数据 | 文件上传 |

---

## 7. 一句话总结

> **网络传输只能传字符串，JSON 是一种结构化的字符串格式，`json()` 方法把它从字符串还原成代码能直接使用的对象。**

就像寄快递：
- **发货前**：把物品（对象）装进箱子打包（序列化成 JSON 字符串）
- **运输中**：箱子在卡车上（HTTP 传输字符串）
- **收货后**：拆开箱子取出物品（`json()` 解析成对象）
