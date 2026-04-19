# TypeScript 类型定义放置原则

## 疑问：是不是在很多地方都要使用到某个类型的时候才需要把类型声明写到 types.ts 里？

**答案：是的，基本原则是：多个地方共享的类型才放到 `types.ts`，只用一次的就写在原地。**

---

## 1. 类型定义的放置原则

| 场景 | 放在哪里 | 例子 |
|------|---------|------|
| **多个文件共享** | `types.ts` | `TodoItem`、`Database` |
| **只用一次** | 写在原地（组件文件内） | 组件的 Props |
| **某个功能专用** | 该功能文件内 | `AddItemForm` 的专属类型 |

---

## 2. 本项目的实际情况

### 前端 `client/src/types.ts`

只有 **4 个共享类型**：

```typescript
// 被多个组件共享的数据结构
export interface TodoItem {
    id: string;
    name: string;
    completed: boolean;
}

// 创建待办事项的请求体
export interface CreateItemBody {
    name: string;
}

// 通用 API 响应类型
export interface ApiResponse<T> {
    data?: T;
    error?: string;
}
```

**为什么放这里：**
- `TodoItem` → 被 `TodoListCard`、`ItemDisplay`、`AddNewItemForm` 等多个组件使用
- `CreateItemBody` → 前后端都要用到
- `ApiResponse<T>` → 通用的响应格式

### 后端 `backend/src/types.ts`

```typescript
// 被 routes、sqlite、mysql 共享
export interface TodoItem {
    id: string;
    name: string;
    completed: boolean;
}

// 被 sqlite.ts、mysql.ts 实现
export interface Database {
    init(): Promise<void>;
    teardown(): Promise<void>;
    getItems(): Promise<TodoItem[]>;
    // ...
}
```

**为什么放这里：**
- `TodoItem` → 前后端数据结构一致，共享定义
- `Database` → 抽象接口，多个数据库实现共用

---

## 3. 反例：不该放 types.ts 的情况

### ❌ 错误做法

```typescript
// types.ts - 不该放这里！
interface AddNewItemFormProps {
    onNewItem: (item: TodoItem) => void;
}

interface GreetingProps {
    name?: string;
}
```

**原因：**
- 这些 Props 只有对应组件自己用
- 放到 `types.ts` 会造成文件臃肿
- 其他文件不需要知道这些内部类型

### ✅ 正确做法

```typescript
// AddNewItemForm.tsx - 写在组件文件里
interface AddNewItemFormProps {
    onNewItem: (item: TodoItem) => void;
}

export function AddNewItemForm({ onNewItem }: AddNewItemFormProps) {
    // ...
}
```

```typescript
// Greeting.tsx - 写在组件文件里
interface GreetingProps {
    name?: string;
}

export function Greeting({ name }: GreetingProps) {
    // ...
}
```

---

## 4. 目录结构对比

### ❌ 混乱的做法（所有类型都放 types.ts）

```
src/
├── types.ts          # 臃肿：50+ 个类型
├── components/
│   ├── AddNewItemForm.tsx   # 还要跨文件引类型
│   ├── ItemDisplay.tsx
│   └── TodoListCard.tsx
```

### ✅ 清晰的做法（共享的放 types.ts，专用的就近放）

```
src/
├── types.ts          # 精简：只有共享的 3-4 个类型
├── components/
│   ├── AddNewItemForm.tsx   # Props 定义在文件内
│   │   └── interface AddNewItemFormProps { ... }
│   ├── ItemDisplay.tsx      # Props 定义在文件内
│   │   └── interface ItemDisplayProps { ... }
│   └── TodoListCard.tsx
```

---

## 5. 决策流程图

```
定义了一个新类型
        ↓
    多个文件要用？
        ↓
    ┌───┴───┐
   是       否
    ↓       ↓
 types.ts   该类型使用的文件内
（共享仓库）  （就近原则）
```

---

## 6. 实际项目中的例子

### 本项目中的 Props（写在组件文件内）

**ItemDisplay.tsx：**
```typescript
// 只有这个组件用，写在文件内
interface ItemDisplayProps {
    item: TodoItem;              // ← 引用共享类型
    onItemUpdate: (item: TodoItem) => void;
    onItemRemoval: (item: TodoItem) => void;
}

export function ItemDisplay({ item, onItemUpdate, onItemRemoval }: ItemDisplayProps) {
    // ...
}
```

**注意：** `TodoItem` 是从 `types.ts` 导入的（共享类型），但 `ItemDisplayProps` 是组件专属的，写在原地。

---

## 7. 一句话总结

> **`types.ts` 是"公共仓库"，只放大家都要用的类型。自己专用的类型就放在自己家里（原文件）。**

---

## 8. 类比理解

| 类型放置 | 类比 | 说明 |
|---------|------|------|
| **types.ts** | 小区公共仓库 | 大家都要用的工具放这里（锤子、梯子） |
| **组件文件内的类型** | 自己家的工具箱 | 只有自己用的工具放这里（专用螺丝刀） |
| **导入共享类型** | 去公共仓库借工具 | `import { TodoItem } from '../types'` |
| **定义专属类型** | 买自己的工具 | `interface MyComponentProps { ... }` |

**原则：** 不要为了"统一"而统一，该共享的共享，该私有的私有。
