# useEffect 使用场景指南

## 核心区别

| 场景 | 是否使用 useEffect | 触发方式 | 代码示例 |
|------|------------------|---------|---------|
| **组件挂载时自动获取数据** | ✅ **使用** | 被动执行（渲染后自动） | `useEffect(() => { fetch() }, [])` |
| **用户点击后发送请求** | ❌ **不使用** | 主动执行（事件触发） | `onClick={() => fetch()}` |
| **定时/周期性操作** | ✅ **使用** | 被动执行（设定间隔） | `useEffect(() => { setInterval(...) }, [])` |
| **订阅/取消订阅** | ✅ **使用** | 被动执行（挂载订阅，卸载取消）| `useEffect(() => { subscribe(); return () => unsubscribe() }, [])` |

---

## ✅ 使用 useEffect 的场景

### 1. 页面加载时获取初始数据

```tsx
// TodoListCard.tsx
useEffect(() => {
    const fetchItems = async () => {
        const response = await fetch('/api/items');
        const data = await response.json();
        setItems(data);
    };
    fetchItems();
}, []); // 依赖数组是空数组 = 只在挂载时执行
```

**为什么用 useEffect？**
- 需要在组件"出生"时自动执行
- 不依赖用户操作
- 只执行一次（避免无限循环）

---

### 2. 订阅外部数据源

```tsx
useEffect(() => {
    // 组件挂载时订阅
    const subscription = api.subscribe(userId);

    // 组件卸载时取消订阅（清理函数）
    return () => {
        subscription.unsubscribe();
    };
}, [userId]);
```

**为什么用 useEffect？**
- 需要在特定生命周期执行（挂载订阅、卸载取消）
- 防止内存泄漏

---

### 3. 定时器操作

```tsx
useEffect(() => {
    const timer = setInterval(() => {
        console.log('每秒执行一次');
    }, 1000);

    // 清理定时器
    return () => clearInterval(timer);
}, []);
```

**为什么用 useEffect？**
- 需要在组件挂载时启动
- 需要在组件卸载时清理

---

## ❌ 不使用 useEffect 的场景

### 1. 用户点击按钮后发送请求

```tsx
// ✅ 正确：直接在事件处理函数中使用
const submitNewItem = async (e: FormEvent) => {
    e.preventDefault();

    // 点击后才执行 fetch
    const response = await fetch('/api/items', {
        method: 'POST',
        body: JSON.stringify({ name: newItem })
    });

    const data = await response.json();
    onNewItem(data);
};

// 绑定到表单提交
<Form onSubmit={submitNewItem}>
```

**为什么不用 useEffect？**
- 不需要在渲染时自动执行
- 由用户点击事件触发
- 放在事件处理函数中更直观

---

### 2. 用户输入时实时搜索

```tsx
// ❌ 错误：每次输入都触发 useEffect
useEffect(() => {
    fetch(`/api/search?q=${searchTerm}`);
}, [searchTerm]);

// ✅ 正确：用户点击搜索按钮时才请求
const handleSearch = () => {
    fetch(`/api/search?q=${searchTerm}`);
};

<button onClick={handleSearch}>搜索</button>
```

---

## 🎯 记忆口诀

> **自动跑 → useEffect**
> **手动跑 → 事件函数**

| 触发条件 | 处理方式 |
|---------|---------|
| 页面加载就要数据 | `useEffect(() => fetch(), [])` |
| 用户点击才要数据 | `onClick={() => fetch()}` |
| 状态变化就要执行 | `useEffect(() => {...}, [state])` |
| 用户提交才要执行 | `onSubmit={() => fetch()}` |

---

## ⚠️ 常见误区

### 误区 1：所有 fetch 都用 useEffect

```tsx
// ❌ 错误
useEffect(() => {
    const submit = async () => {
        await fetch('/api/items', {method: 'POST'});
    };
    submit();
}, []); // 这会在挂载时自动提交！不需要！
```

### 误区 2：在 useEffect 里直接修改 DOM

```tsx
// ❌ 错误（React 不推荐）
useEffect(() => {
    document.getElementById('box').style.color = 'red';
}, []);

// ✅ 正确（使用 ref）
const boxRef = useRef(null);
useEffect(() => {
    boxRef.current.style.color = 'red';
}, []);
```

---

## 📊 决策流程图

```
需要发送请求？
    ↓
是页面加载时自动获取？
    ↓ 是
使用 useEffect
    ↓
是用户点击/交互后获取？
    ↓ 是
使用事件处理函数（onClick/onSubmit）
```

---

## 💡 一句话总结

> **`useEffect` 用于"组件挂载或更新时自动执行"的副作用。用户点击触发的操作直接在事件处理函数中执行，不需要 useEffect。**

**简单记：**
- 自动跑（页面加载就要数据）→ `useEffect`
- 手动跑（点击按钮才发请求）→ 事件函数
