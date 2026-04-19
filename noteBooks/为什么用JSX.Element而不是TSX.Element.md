# 为什么用 React.JSX.Element 而不是 React.TSX.Element

## 疑问：`function App(): React.JSX.Element` 这里为什么不写 `React.TSX.Element`？

**答案：类型系统里只有 `JSX.Element`，没有 `TSX.Element` 这个概念。**

---

## 1. 原因解释

| 概念 | 含义 | 区别 |
|------|------|------|
| **JSX** | JavaScript XML 语法扩展 | 一种语法标准（可以在 JS/TS 中写 HTML） |
| **TSX** | TypeScript + JSX | 只是**文件扩展名**（.tsx），不是类型 |
| **JSX.Element** | 类型定义 | 表示 JSX 元素类型 |

---

## 2. 为什么不是 TSX.Element

```typescript
// ✅ 正确：JSX.Element 是标准类型
function App(): React.JSX.Element {
    return <div>Hello</div>;
}

// ❌ 错误：不存在 TSX.Element 这个类型
function App(): React.TSX.Element {  // 报错！TS 会提示：
    return <div>Hello</div>;         // 命名空间 "React" 没有已导出的成员 "TSX"
}
```

**TypeScript 编译器报错：**
```
TS2694: Namespace 'React' has no exported member named 'TSX'. 
Did you mean 'JSX'?
```

---

## 3. 关系梳理

```
文件层面：          语法层面：           类型层面：

App.tsx  ─────→   TSX 语法  ─────→   JSX.Element 类型
(.tsx 扩展名)     (TypeScript       (React 组件
                 支持 JSX)          返回类型)
```

**三个层面各司其职：**

| 层面 | 名称 | 作用 |
|------|------|------|
| **文件后缀** | `.tsx` | 告诉编译器"这个文件用了 JSX 语法" |
| **语法标准** | JSX | 允许在 JavaScript/TypeScript 中写类似 HTML 的代码 |
| **类型定义** | `JSX.Element` | TypeScript 用来描述 JSX 元素的类型 |

---

## 4. 为什么 TSX 只是文件扩展名

### TSX = TypeScript + JSX

```
.ts 文件  +  JSX 语法  =  .tsx 文件
            ↓
        需要特殊编译器支持
            ↓
        最终编译成 .js
```

**对比：**

| 扩展名 | 含义 | 能否用 JSX |
|--------|------|-----------|
| `.js` | 纯 JavaScript | ❌ 不能 |
| `.ts` | TypeScript | ❌ 不能 |
| `.jsx` | JavaScript + JSX | ✅ 能 |
| `.tsx` | TypeScript + JSX | ✅ 能 |

**关键点：** `.tsx` 只是**文件扩展名**，告诉编译器"这个文件需要支持 JSX 语法"，但它本身**不是类型名称**。

---

## 5. 其他框架的 JSX

JSX 不是 React 特有的，其他框架也可以用，但类型命名方式一致：

```typescript
// React
const element: React.JSX.Element = <div />;

// Preact（轻量级 React 替代品）
const element: preact.JSX.Element = <div />;

// Solid（性能优先的响应式框架）
const element: Solid.JSX.Element = <div />;

// Vue（3.0 版本支持 JSX）
const element: Vue.JSX.Element = <div />;
```

**注意：** 都是 `JSX.Element`，没有 `TSX.Element`！

---

## 6. 总结对比

| 术语 | 类别 | 用途 | 示例 |
|------|------|------|------|
| **JSX** | 语法标准 | 在 JS 中写 HTML 的语法扩展 | `<div className="app" />` |
| **TSX** | 文件扩展名 | 表示"TypeScript + JSX" | `App.tsx` |
| **JSX.Element** | 类型 | 描述 JSX 元素的 TypeScript 类型 | `React.JSX.Element` |
| **TSX.Element** | ❌ 不存在 | 没有这个类型！ | 编译报错 |

---

## 7. 一句话总结

> **TSX 是文件格式，JSX 是语法和类型，所以类型叫 `JSX.Element`，没有 `TSX.Element`。**

---

## 8. 类比理解

| 类比 | TSX | JSX | JSX.Element |
|------|-----|-----|-------------|
| **文件格式** | `.docx` 文件 | Word 语法 | 文档内容类型 |
| **音乐** | `.mp3` 文件 | 音频编码标准 | 音频数据类型 |
| **视频** | `.mp4` 文件 | H.264 编码 | 视频帧类型 |

**记忆口诀：**

> 文件用 **TSX**，语法用 **JSX**，类型用 **JSX.Element**。
