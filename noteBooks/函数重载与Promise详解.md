# 函数重载与 Promise 详解

## 第一部分：函数重载的意义

### 疑问：直接用联合类型不就行了吗？

**联合类型的写法：**

```typescript
function getItem(id: string | string[]): Promise<TodoItem | TodoItem[]> {
    if (Array.isArray(id)) {
        return Promise.all(id.map(i => fetchItem(i)));
    }
    return fetchItem(id);
}
```

**问题：** 使用时返回类型不明确

```typescript
const result = await getItem("123");
// result 的类型是 TodoItem | TodoItem[]
// ❌ TypeScript 不知道到底是单个还是数组，需要你自己判断
```

---

### 函数重载的优势

**重载写法：**

```typescript
// 告诉 TypeScript：传 string 返回 TodoItem
function getItem(id: string): Promise<TodoItem>;

// 告诉 TypeScript：传 string[] 返回 TodoItem[]
function getItem(id: string[]): Promise<TodoItem[]>;

// 实际实现（处理所有情况）
function getItem(id: string | string[]): Promise<TodoItem | TodoItem[]> {
    if (Array.isArray(id)) {
        return Promise.all(id.map(i => fetchItem(i)));
    }
    return fetchItem(id);
}
```

**使用时的优势：**

```typescript
const item = await getItem("123");      // ✅ TypeScript 知道是 TodoItem
const items = await getItem(["1","2"]); // ✅ TypeScript 知道是 TodoItem[]
```

**关键区别：**

| 特性 | 联合类型 | 函数重载 |
|------|---------|---------|
| 返回类型 | 模糊（A \| B） | 精确（根据输入确定） |
| IDE 提示 | 需要手动判断 | 自动推断 |
| 代码体验 | 需要类型守卫 | 直接知道类型 |

**一句话：联合类型 = "随便传哪个都行"，重载 = "传不同的，得到不同的"**

---

## 第二部分：重载代码逐行详解

### 完整代码

```typescript
// 重载签名 1：传入单个 ID
function getItem(id: string): Promise<TodoItem>;

// 重载签名 2：传入多个 ID（数组）
function getItem(id: string[]): Promise<TodoItem[]>;

// 实现签名（必须能处理所有情况）
function getItem(id: string | string[]): Promise<TodoItem | TodoItem[]> {
    if (Array.isArray(id)) {
        return Promise.all(id.map(i => fetchItem(i)));
    }
    return fetchItem(id);
}
```

---

### 第 1-4 行：重载签名（声明）

```typescript
function getItem(id: string): Promise<TodoItem>;
function getItem(id: string[]): Promise<TodoItem[]>;
```

**作用：** 告诉 TypeScript 编译器，这个函数有两种调用方式

| 重载签名 | 含义 |
|---------|------|
| `function getItem(id: string): Promise<TodoItem>` | 如果传 `string`，返回 `Promise<TodoItem>` |
| `function getItem(id: string[]): Promise<TodoItem[]>` | 如果传 `string[]`，返回 `Promise<TodoItem[]>` |

**注意：** 这两行只有声明，没有函数体（没有 `{}`）

---

### 第 6-10 行：实现签名（实际代码）

```typescript
function getItem(id: string | string[]): Promise<TodoItem | TodoItem[]> {
    if (Array.isArray(id)) {
        return Promise.all(id.map(i => fetchItem(i)));
    }
    return fetchItem(id);
}
```

**第 6 行：函数定义**
- `id: string | string[]`：参数可以是 string 或 string[]（联合类型，覆盖所有情况）
- `Promise<TodoItem | TodoItem[]>`：返回值也可能是单个或数组

**第 7 行：判断是否为数组**
```typescript
if (Array.isArray(id)) {
```
- `Array.isArray(id)`：内置方法，判断 `id` 是不是数组
- 如果是数组，走第 8 行的逻辑
- 如果不是数组，走第 10 行的逻辑

---

## 第三部分：Promise.all 详解

### 疑问：Promise.all 是干什么的？

**作用：等所有异步操作都完成，再一起返回结果。**

### 比喻

想象你同时点了 3 个外卖：
- 奶茶 → 等 10 分钟
- 披萨 → 等 20 分钟
- 寿司 → 等 15 分钟

| 方式 | 行为 | 总时间 |
|------|------|--------|
| **不用 Promise.all** | 奶茶到了先吃，披萨到了再吃... | 45 分钟（乱糟糟） |
| **用 Promise.all** | 等三份全部到了，再一起吃 | 20 分钟（等最慢的那个） |

### 代码对比

**写法一：一个一个等（串行，慢）**

```typescript
const item1 = await fetchItem("1");  // 等 1 秒
const item2 = await fetchItem("2");  // 再等 1 秒
const item3 = await fetchItem("3");  // 再等 1 秒
// 总共花了 3 秒
```

**写法二：Promise.all（并行，快）**

```typescript
const items = await Promise.all([
    fetchItem("1"),  // 立即开始
    fetchItem("2"),  // 立即开始（不等待）
    fetchItem("3")   // 立即开始（不等待）
]);
// 三个查询同时进行，总共只花 1 秒（等最慢的那个）
```

### 流程图

```
串行（一个一个等）：                    并行（Promise.all）：

fetchItem("1") ────────────┐          fetchItem("1") ──┐
         ↓                 │          fetchItem("2") ──┼── Promise.all ───┐
fetchItem("2") ────────────┤  3秒     fetchItem("3") ──┘                  │ 1秒
         ↓                 │                                            ↓
fetchItem("3") ────────────┘                                    [结果1, 结果2, 结果3]
         ↓
[结果1, 结果2, 结果3]
```

---

## 第四部分：id.map 详解

### 疑问：`id.map(i => fetchItem(i))` 在干嘛？

**拆解：**

```typescript
id.map(i => fetchItem(i))
```

假设 `id = ["1", "2", "3"]`

| 步骤 | 代码 | 结果 |
|------|------|------|
| 1 | `["1", "2", "3"].map(i => fetchItem(i))` | 对数组每个元素执行函数 |
| 2 | `fetchItem("1")` | 返回 `Promise<TodoItem>` |
| 3 | `fetchItem("2")` | 返回 `Promise<TodoItem>` |
| 4 | `fetchItem("3")` | 返回 `Promise<TodoItem>` |
| 5 | 最终结果 | `[Promise<TodoItem>, Promise<TodoItem>, Promise<TodoItem>]` |

**配合 Promise.all：**

```typescript
Promise.all(id.map(i => fetchItem(i)))
// = Promise.all([Promise<TodoItem>, Promise<TodoItem>, Promise<TodoItem>])
// = Promise<TodoItem[]>
// 等所有 Promise 完成后，变成 [TodoItem, TodoItem, TodoItem]
```

### 完整数据流

```
传入：["1", "2", "3"]
         ↓
   id.map(i => fetchItem(i))
         ↓
   [fetchItem("1"), fetchItem("2"), fetchItem("3")]
         ↓
   [Promise<TodoItem>, Promise<TodoItem>, Promise<TodoItem>]
         ↓
   Promise.all([...])
         ↓
   等待全部完成...
         ↓
   [TodoItem, TodoItem, TodoItem]
```

---

## 第五部分：fetchItem 是什么？

**假设的底层函数**，根据 ID 查询数据库：

```typescript
// 模拟底层数据库查询
function fetchItem(id: string): Promise<TodoItem> {
    return db.query('SELECT * FROM todo_items WHERE id = ?', [id]);
}
```

**作用：** 查询单个待办事项

---

## 第六部分：总结对比

### 传入单个 ID

```typescript
const item = await getItem("123");  // id = "123"（字符串）

// 执行流程：
// 1. Array.isArray("123") → false
// 2. 走 else 分支
// 3. return fetchItem("123")
// 4. 返回 Promise<TodoItem>
// 5. await 后得到 TodoItem
```

### 传入多个 ID（数组）

```typescript
const items = await getItem(["1", "2", "3"]);  // id = ["1", "2", "3"]（数组）

// 执行流程：
// 1. Array.isArray(["1", "2", "3"]) → true
// 2. 走 if 分支
// 3. id.map(...) → [fetchItem("1"), fetchItem("2"), fetchItem("3")]
// 4. Promise.all([...]) → 等待全部完成
// 5. 返回 Promise<TodoItem[]>
// 6. await 后得到 [TodoItem, TodoItem, TodoItem]
```

---

## 第七部分：一句话总结

| 概念 | 一句话解释 |
|------|-----------|
| **函数重载** | 同样的函数名，不同的参数类型，返回精确的类型 |
| **Promise.all** | 等所有异步任务都完成，再一起返回 |
| **id.map** | 对数组每个元素执行操作，返回新数组 |
| **Array.isArray** | 判断一个值是不是数组 |

**整体一句话：**

> **函数重载让类型更精确，Promise.all 让并行更高效，两者配合实现"传单个查单个，传多个并行查多个"。**
