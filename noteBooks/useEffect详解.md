# useEffect 完全指南

> React 函数组件的"副作用管家"

---

## 🎯 一句话定义

**useEffect** 是 React 提供的 Hook，用于在函数组件中执行**副作用**操作，并控制这些操作的执行时机。

```typescript
useEffect(() => {
  // 副作用代码在这里执行
}, [依赖数组]);
```

---

## 📚 什么是"副作用"（Side Effect）？

### 纯函数 vs 副作用

| 类型 | 特点 | 例子 |
|------|------|------|
| **纯函数** | 只依赖输入参数，不改变外部世界 | `a + b`、`array.map()` |
| **副作用** | 与外部世界交互，可能改变外部状态 | 网络请求、DOM操作、定时器 |

### 副作用示例

```typescript
// ✅ 纯函数：只计算，不改变外部
function add(a: number, b: number): number {
  return a + b;
}

// ⚠️ 副作用：与外部世界交互
function doSideEffects() {
  fetch('/api/data');           // 网络请求
  console.log('hello');          // 操作控制台
  document.title = 'New Title';  // 修改 DOM
  localStorage.setItem('key', 'value');  // 操作本地存储
}
```

> **React 组件应该是纯函数，但应用需要副作用。useEffect 就是管理副作用的"安全通道"。**

---

## ⏰ 三个执行时机（依赖数组的奥秘）

依赖数组决定了 useEffect 什么时候执行：

### 1️⃣ 只在挂载时执行（`[]`）

```typescript
useEffect(() => {
  console.log('组件出生了！只执行一次');
}, []);  // 空数组 = 只执行一次
```

**使用场景：**
- 页面加载时获取数据
- 订阅事件（ Websocket、EventListener ）
- 初始化第三方库

**类比：** 进入房间，**开灯**（只做一次）

---

### 2️⃣ 挂载 + 依赖变化时执行（`[dep1, dep2]`）

```typescript
const [count, setCount] = useState(0);

useEffect(() => {
  console.log(`count 变化了：${count}`);
}, [count]);  // 依赖 count，count 变就执行
```

**使用场景：**
- 监听某个状态变化后执行操作
- 根据 props 变化重新获取数据
- 同步状态到本地存储

**类比：** 监控摄像头，**有人动就记录**

---

### 3️⃣ 每次渲染都执行（不写依赖数组）

```typescript
useEffect(() => {
  console.log('每次渲染都执行');
});  // 没有第二个参数
```

**⚠️ 慎用！容易导致无限循环**

**使用场景：**
- 很少使用
- 只在需要跟踪每次渲染时

**类比：** 每次进门都**全面检查一遍**（性能消耗大）

---

## 📊 执行时机对比表

| 依赖数组 | 挂载时 | 更新时 | 卸载前 | 使用频率 |
|---------|-------|-------|--------|---------|
| `[]` | ✅ | ❌ | ✅（cleanup） | ⭐⭐⭐⭐⭐ |
| `[a, b]` | ✅ | 依赖变时✅ | ✅（cleanup） | ⭐⭐⭐⭐ |
| 不写 | ✅ | 每次✅ | ✅（cleanup） | ⭐⭐ |

---

## 💡 在 TodoListCard 中的实际应用

```typescript
export function TodoListCard() {
  const [items, setItems] = useState<TodoItem[] | null>(null);

  // 🔥 核心：页面加载时获取数据
  useEffect(() => {
    const fetchItems = async (): Promise<void> => {
      try {
        const response = await fetch('/api/items');
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data: TodoItem[] = await response.json();
        setItems(data);  // 拿到数据，更新状态
      } catch (error) {
        console.error('Failed to fetch items:', error);
      }
    };

    fetchItems();
  }, []);  // ← 空数组，只执行一次

  if (items === null) {
    return <div>Loading...</div>;  // 数据还没回来，显示加载中
  }

  return <div>{/* 渲染列表 */}</div>;
}
```

### 为什么这里必须用 useEffect？

#### ❌ 错误写法（不用 useEffect）

```typescript
function TodoListCard() {
  // 灾难：每次渲染都发请求！
  fetch('/api/items')
    .then(res => res.json())
    .then(data => setItems(data));

  return <div>...</div>;
}
```

**死循环流程：**
```
渲染 → 发请求 → setItems → 状态更新 → 重新渲染 → 又发请求 → ...
  ↑___________________________________________________________|
                         无限循环！💥
```

#### ✅ 正确写法（用 useEffect）

```
组件挂载（第一次显示）
    ↓
useEffect 执行（只这一次，因为 []）
    ↓
发请求 → 拿到数据 → setItems
    ↓
重新渲染（但 useEffect 不会再次执行）
    ↓
页面显示数据，安静待命 ✅
```

---

## 🎬 常见使用场景

### 场景 1：数据获取（Data Fetching）

```typescript
useEffect(() => {
  const loadData = async () => {
    const response = await fetch('/api/users');
    const data = await response.json();
    setUsers(data);
  };

  loadData();
}, []);
```

---

### 场景 2：订阅与取消订阅（Subscription）

```typescript
useEffect(() => {
  // 挂载时：建立连接
  const ws = new WebSocket('ws://example.com');
  ws.onmessage = (event) => {
    setMessage(event.data);
  };

  // 卸载时：清理连接（防止内存泄漏）
  return () => {
    ws.close();
  };
}, []);
```

> **return 的函数叫 "cleanup"，组件卸载时执行**

---

### 场景 3：同步状态到 DOM

```typescript
useEffect(() => {
  // 同步到页面标题
  document.title = `未读消息: ${unreadCount}`;
}, [unreadCount]);
```

---

### 场景 4：监听路由变化

```typescript
useEffect(() => {
  // URL 变化时执行
  console.log('当前路径:', location.pathname);
  // 发送页面浏览统计
  analytics.trackPageView(location.pathname);
}, [location.pathname]);
```

---

## ⚠️ 关键规则

### 规则 1：不要在循环、条件或嵌套函数中调用

```typescript
// ❌ 错误：在条件中调用
if (condition) {
  useEffect(() => { ... }, []);
}

// ❌ 错误：在循环中调用
for (let i = 0; i < 10; i++) {
  useEffect(() => { ... }, []);
}

// ✅ 正确：始终在组件顶层调用
function Component() {
  useEffect(() => { ... }, []);
  return <div />;
}
```

---

### 规则 2：诚实声明所有依赖

```typescript
const [count, setCount] = useState(0);

// ❌ 错误：用到了 count 但没声明
useEffect(() => {
  console.log(count);  // 用到了 count
}, []);                  // 但没在依赖数组里！

// ✅ 正确：所有用到的变量都要声明
useEffect(() => {
  console.log(count);
}, [count]);  // 诚实声明依赖
```

**ESLint 插件 `react-hooks/exhaustive-deps` 会自动检查！**

---

### 规则 3：清理副作用（Cleanup）

如果副作用需要清理（订阅、定时器等），记得 return 清理函数：

```typescript
useEffect(() => {
  const timer = setInterval(() => {
    console.log('tick');
  }, 1000);

  // ✅ 清理函数：组件卸载时执行
  return () => {
    clearInterval(timer);
    console.log('定时器已清理');
  };
}, []);
```

**不清理的后果：**
- 内存泄漏
- 重复订阅
- 组件卸载后还在操作已不存在的 DOM

---

## 🧠 记忆口诀

```
useEffect 三要素：
  一写回调函数体，
  二填依赖数组里，
  三有清理 return 别忘记！

依赖数组三种情：
  空数组 [] 执行一次（挂载），
  有依赖 [a] 变化执行，
  不写依赖每次执行（慎用）！
```

---

## 📚 相关 Hook 对比

| Hook | 用途 | 执行时机 |
|------|------|---------|
| `useState` | 管理状态 | 每次渲染 |
| `useEffect` | 执行副作用 | 挂载/更新后 |
| `useLayoutEffect` | 同步执行副作用（阻塞渲染） | 挂载/更新后（浏览器绘制前）|
| `useMemo` | 缓存计算结果 | 依赖变化时 |
| `useCallback` | 缓存函数 | 依赖变化时 |

---

## 📝 总结

> **useEffect 是 React 函数组件中处理副作用的标准方式。通过依赖数组控制执行时机，让副作用代码在正确的时间执行，同时避免内存泄漏和无限循环。**

### 核心要点

1. **作用**：让函数组件能安全执行副作用
2. **时机**：通过依赖数组控制（`[]`、`[dep]`、不写）
3. **清理**：需要时返回 cleanup 函数
4. **规则**：诚实声明依赖，不在条件/循环中调用

---

## 🔗 延伸阅读

- [React 官方文档 - useEffect](https://react.dev/reference/react/useEffect)
- [A Complete Guide to useEffect](https://overreacted.io/a-complete-guide-to-useeffect/)
- [React Hooks 最佳实践](https://react.dev/learn/thinking-in-react)

---

> 💡 **学习建议**：先掌握 `useEffect(() => {}, [])`（挂载时执行），再学带依赖的用法，最后理解 cleanup。

*Created for testReact Project*
