# React 状态提升设计模式详解

## 问题描述

**为什么 `onNewItem` 函数要写在父组件 `TodoListCard.tsx` 里，而不是子组件 `AddNewItemForm.tsx` 里？**

```typescript
// TodoListCard.tsx（父组件）
const onNewItem = useCallback((newItem: TodoItem): void => {
    if (items === null) return;
    setItems([...items, newItem]);  // 修改 items 状态
}, [items]);

// 传给子组件
<AddItemForm onNewItem={onNewItem} />
```

## 直接原因

**因为 `items` 状态在父组件里定义，只有父组件能修改它！**

```
TodoListCard.tsx（父组件）
├── 拥有 items 状态（useState）
├── 负责增删改查所有操作
│
├── AddNewItemForm.tsx（子组件）
│   └── 只负责"收集用户输入"
│   └── 不知道 items 存在！
│
└── ItemDisplay.tsx（子组件）
    └── 只负责"显示一行"
    └── 也不知道 items 存在！
```

## 核心概念：状态提升（Lifting State Up）

React 推荐将**共享状态**提升到**最近的共同父组件**中管理。

### 状态分布原则

| 状态位置 | 职责 | 原因 |
|---------|------|------|
| **父组件** | 管理数据（items） | 多个子组件需要共享/修改同一数据 |
| **子组件** | 管理 UI（输入框值） | 只有自己用到的局部状态 |

## 数据流：子 → 父 → 子

### 完整流程图

```
用户点击"添加"
    │
    ▼
AddNewItemForm（子组件）
    │
    ├── 收集输入：{ name: "买牛奶" }
    │
    └── 调用 onNewItem(newItem)  ← "通知父组件"
            │
            ▼
    TodoListCard（父组件）
            │
            ├── 收到 newItem
            │
            └── setItems([...items, newItem])  ← "修改状态"
                    │
                    ▼
            React 重新渲染
                    │
                    ▼
    ItemDisplay（子组件）
            │
            └── 显示新列表（包含"买牛奶"）
```

### 代码示例

#### 子组件（AddNewItemForm.tsx）

```typescript
// 子组件只负责：收集输入、调用父传的函数
function AddItemForm({ onNewItem }: { onNewItem: (item: TodoItem) => void }) {
    const [inputValue, setInputValue] = useState('');
    
    const handleSubmit = async () => {
        // 1. 调用后端 API 创建
        const response = await fetch('/api/items', {
            method: 'POST',
            body: JSON.stringify({ name: inputValue })
        });
        const newItem = await response.json();
        
        // 2. 不直接改列表，而是"通知"父组件
        onNewItem(newItem);  // ← 调用父组件传的函数！
        
        // 3. 清空输入框（自己的局部状态）
        setInputValue('');
    };
    
    return (
        <form onSubmit={handleSubmit}>
            <input value={inputValue} onChange={e => setInputValue(e.target.value)} />
            <button type="submit">添加</button>
        </form>
    );
}
```

**子组件的特点**：
- 不知道 `items` 存在
- 不直接修改列表
- 只做两件事：收集输入、通知父组件

#### 父组件（TodoListCard.tsx）

```typescript
// 父组件定义：收到通知后怎么改状态
export function TodoListCard() {
    const [items, setItems] = useState<TodoItem[] | null>(null);
    
    // 定义"添加新项"的处理逻辑
    const onNewItem = useCallback((newItem: TodoItem): void => {
        if (items === null) return;
        // 只有父组件能调用 setItems！
        setItems([...items, newItem]);
    }, [items]);
    
    // 传给子组件
    return (
        <>
            <AddItemForm onNewItem={onNewItem} />
            {items?.map(item => (
                <ItemDisplay key={item.id} item={item} />
            ))}
        </>
    );
}
```

**父组件的特点**：
- 拥有 `items` 状态
- 定义所有修改逻辑
- 通过 props 把函数传给子组件

## 错误写法对比

### ❌ 错误：写在子组件里（直接修改）

```typescript
// AddNewItemForm.tsx
function AddItemForm() {
    const handleSubmit = async () => {
        const newItem = await createItem();
        // 子组件直接改 items？不行！
        setItems([...items, newItem]);  // ❌ 报错！items is not defined
    };
}
```

**问题**：
- 子组件拿不到 `items`
- 即使拿到了，父子状态不同步
- 违反 React 单向数据流原则
- 多个子组件同时修改会导致混乱

### ✅ 正确：写在父组件里（回调通知）

```typescript
// 父组件定义修改逻辑
const onNewItem = useCallback((newItem: TodoItem) => {
    setItems([...items, newItem]);
}, [items]);

// 子组件只负责通知
onNewItem(newItem);  // 调用父组件传的函数
```

**优势**：
- 单一数据源（只有父组件管理 `items`）
- 状态变化可预测
- 子组件简单纯粹

## 为什么这样做？好处是什么？

| 好处 | 说明 |
|------|------|
| **单一数据源** | 只有父组件管理 `items`，不会乱 |
| **子组件简单** | 子组件只负责 UI，不管理状态，代码更少 |
| **可复用** | `AddNewItemForm` 可以在别处用，只要传不同回调 |
| **好测试** | 子组件不依赖具体数据逻辑，容易单元测试 |
| **数据流清晰** | 始终向下传数据，向上传事件，易于追踪 |

## 记忆口诀

```
状态提升原则：
┌─────────────────────────────────────────┐
│                                         │
│   状态在哪里？→ 提升到最近共同父组件      │
│                                         │
│   子组件能改吗？→ 不能，只能"通知"父组件  │
│                                         │
│   数据怎么流？→ 父传子（props），子通知父（回调）│
│                                         │
└─────────────────────────────────────────┘
```

## 总结

> **`onNewItem` 写在父组件是因为 `items` 状态在父组件里。子组件通过"回调函数"通知父组件，父组件收到通知后修改状态，再重新渲染子组件。这是 React 的"状态提升"设计模式，确保数据单向流动、状态管理清晰。**

## 扩展阅读

- [React 官方文档 - 状态提升](https://zh-hans.react.dev/learn/thinking-in-react#step-4-identify-where-your-state-should-live)
- [React 官方文档 - 向父组件传递数据](https://zh-hans.react.dev/learn/render-and-commit)