# Document 对象详解

## 疑问：`document` 不是代表 HTML 文件吗？

**答案：`document` 不是 HTML 文件本身，而是浏览器解析 HTML 后创建的"对象"。**

---

## 1. 区别

| 概念 | 是什么 | 比喻 |
|------|--------|------|
| **HTML 文件** | 静态文本文件（`.html`） | 建筑设计图纸 |
| **`document`** | 浏览器内存中的对象 | 按图纸建好的实际建筑 |

---

## 2. 关系流程

```
HTML 文件 (index.html)          document 对象
┌─────────────────┐            ┌─────────────────┐
│ <!DOCTYPE html> │            │ {              │
│ <html>          │   浏览器    │   html: {      │
│   <body>        │ ───────→   │     body: {    │
│     <div id=root>│   解析     │       div: {   │
│     </div>      │            │         id: "root"│
│   </body>       │            │       }        │
│ </html>         │            │     }          │
└─────────────────┘            │   }            │
                               │ }              │
                               └─────────────────┘
                                        ↓
                              JavaScript 通过 document
                              操作网页内容
```

---

## 3. 为什么叫 `document`

**历史原因：** 最早网页叫"文档"（Document）。

`document` 是浏览器提供的**全局对象**，是 JavaScript 操作网页的入口。

---

## 4. 通过 `document` 能做什么

| 操作 | 代码示例 | 作用 |
|------|---------|------|
| **查找元素** | `document.getElementById('root')` | 根据 ID 找到对应元素 |
| **查找元素** | `document.querySelector('.class')` | 根据选择器找到元素 |
| **修改标题** | `document.title = '新标题'` | 改变网页标题 |
| **创建元素** | `document.createElement('div')` | 创建新的 HTML 元素 |
| **修改内容** | `document.body.innerHTML = '...'` | 改变 body 里的内容 |

---

## 5. 代码中的实际使用

**main.tsx 中的代码：**

```typescript
const rootElement = document.getElementById('root');
```

**发生了什么：**

1. 浏览器先加载 `index.html` 文件
2. 浏览器解析 HTML，创建 `document` 对象
3. `document` 对象里包含了所有 HTML 元素
4. JavaScript 通过 `document.getElementById('root')` 找到 `<div id="root">`
5. 返回的是一个**元素对象**，可以进一步操作

---

## 6. 更详细的比喻

| 阶段 | 比喻 | 说明 |
|------|------|------|
| **HTML 文件** | 建筑设计图纸 | 静态的、死的、只是文字描述 |
| **浏览器解析** | 施工队按图纸建房 | 把文字变成实际的建筑结构 |
| **`document`** | 建好的房子 | 活的、可以操作的、有实际功能 |
| **`getElementById`** | 按门牌号找房间 | 在房子里找到具体的房间 |
| **`createElement`** | 新建一个房间 | 在房子里增加新的空间 |

---

## 7. 一句话总结

> **HTML 是死的文本，`document` 是活的对象，代码通过 `document` 来操控网页。**

---

## 8. 相关概念

| 概念 | 关系 | 说明 |
|------|------|------|
| **HTML** | 源头 | 网页的初始内容 |
| **DOM** | 规范 | Document Object Model，文档对象模型的标准 |
| **`document`** | 入口 | 浏览器实现 DOM 的具体对象 |
| **Element** | 成员 | `document` 中的各个元素（如 div、p、span） |

**DOM 树结构：**

```
document (根对象)
    └── html
        ├── head
        │   ├── title
        │   └── meta
        └── body
            ├── div#root  ← React 挂载到这里
            ├── header
            └── footer
```
