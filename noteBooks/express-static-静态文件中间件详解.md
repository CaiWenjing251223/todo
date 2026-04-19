# express.static 静态文件中间件详解

## 疑问一：app.use(express.static(__dirname + '/static')) 是干什么的？

**作用：将 static 文件夹作为静态文件服务器，里面的文件可以直接通过 URL 访问。**

---

## 疑问二：static 文件夹在哪里？

### 路径解析

```typescript
app.use(express.static(__dirname + '/static'));
```

| 部分 | 含义 | 结果 |
|------|------|------|
| `__dirname` | 当前文件所在目录 | `d:/docker_learn/getting-started-todo-app/backend/src` |
| `+ '/static'` | 拼接路径 | `/static` |
| **完整路径** | | `backend/src/static/` |

### 当前状态

```
backend/
└── src/
    ├── index.ts          ← __dirname 在这里
    ├── static/           ← 静态文件夹（目前只有 .gitkeep）
    │   └── .gitkeep      ← 空文件，用于保持空目录
    └── ...
```

### 为什么现在是空的

本项目主要是 **API 服务**（返回 JSON 数据），前端是独立的 React 应用，所以后端不需要提供静态文件。

如果以后需要上传图片或文件，就可以放到这个 `static` 文件夹里。

---

## 疑问三：假设 static 文件夹里有 logo.png，访问路径是什么？

```
文件系统                        URL 访问路径
backend/src/static/    →    http://localhost/
    ├── logo.png       →    http://localhost/logo.png
    ├── style.css      →    http://localhost/style.css
    └── images/        →    http://localhost/images/
        └── photo.jpg  →    http://localhost/images/photo.jpg
```

**关键：不需要在 URL 中写 `/static`！**

---

## 疑问四：为什么不写 static 也能找到？

### 映射原理

`express.static` 会把 `static` 文件夹**"挂载"**到 URL 的根路径 `/` 上。

```javascript
app.use(express.static(__dirname + '/static'));
```

**这行代码的意思是：** 把 `static` 目录下的文件，直接映射到 URL 的根路径 `/`。

### 流程图

```
浏览器请求 http://localhost/logo.png
              ↓
        Express 接收
              ↓
    ┌─────────────────────┐
    │ express.static()    │
    │ 检查：static/       │
    │      有 logo.png？  │
    │      → 有！直接返回 │
    └─────────────────────┘
              ↓
    如果 static 目录下没有
              ↓
    ┌─────────────────────┐
    │   路由处理（如       │
    │   app.get('/api/...')│
    │   检查其他路径）      │
    └─────────────────────┘
```

### 代码层面的解释

```javascript
// 请求 http://localhost/logo.png 时：
// Express 会检查：static 文件夹里有 logo.png 吗？
// 有 → 直接返回
// 没有 → 继续下一个中间件（路由处理）

app.use(express.static(__dirname + '/static'));
//     ↑
//     这里把 static 目录"挂"在了根路径 /
```

---

## 疑问五：什么是 URL 的根路径 `/`？

### URL 结构拆解

```
http://localhost:3000/api/items?name=xxx
│      │         │   │         │   │
│      │         │   │         │   └─ 查询参数
│      │         │   │         └───── 路径（Path）
│      │         │   └─────────────── 根路径 /
│      │         └─────────────────── 端口
│      └───────────────────────────── 域名/主机
└──────────────────────────────────── 协议
```

### 根路径 `/` 是什么意思

**根路径 `/` 表示网站的"根目录"，就像电脑文件系统的 C:\ 或 /。**

| URL | 含义 |
|------|------|
| `http://localhost/` | 网站首页（根路径） |
| `http://localhost/logo.png` | 根路径下的 logo.png 文件 |
| `http://localhost/api/items` | 根路径下的 api/items 子路径 |

### 形象比喻

**把网站比作一栋大楼：**

```
http://localhost/           ← 大楼入口（根路径 /）
         │
         ├── /logo.png      ← 一楼大厅的 logo
         │
         ├── /api/          ← API 部门（子目录）
         │     └── /items   ← API 部门的具体服务
         │
         └── /static/       ← 仓库（static 文件夹）
               └── /images  ← 仓库里的图片区
```

---

## 疑问六：对比——如果写路径前缀会怎样？

### 情况一：挂载到根路径（本项目）

```javascript
app.use(express.static(__dirname + '/static'));
```

```
文件系统                      URL 访问
backend/src/static/logo.png → http://localhost/logo.png
                              ↑
                              不需要写 /static
```

### 情况二：挂载到 /public 子路径

```javascript
app.use('/public', express.static(__dirname + '/static'));
```

```
文件系统                      URL 访问
backend/src/static/logo.png → http://localhost/public/logo.png
                              ↑      ↑
                              根路径  需要写 /public
```

| 挂载方式 | URL | 说明 |
|---------|-----|------|
| `app.use(express.static(...))` | `/logo.png` | 简洁，适合静态文件服务器 |
| `app.use('/public', express.static(...))` | `/public/logo.png` | 有前缀，适合区分 API 和静态文件 |

---

## 疑问七：express.static 的工作流程

### 完整流程

```
┌─────────────────────────────────────────────────────────┐
│                  浏览器请求到达                          │
└─────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────┐
│              1. express.static 中间件                    │
│                                                         │
│   检查：请求路径对应的文件在 static 文件夹里吗？          │
│                                                         │
│   是 → 读取文件 → 返回文件内容 → 结束请求              │
│   否 → 调用 next() → 继续下一个中间件                   │
└─────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────┐
│              2. 路由中间件（如 app.get）                 │
│                                                         │
│   检查：请求路径匹配注册的 API 路由吗？                   │
│                                                         │
│   是 → 执行路由处理函数 → 返回 JSON 数据               │
│   否 → 返回 404 Not Found                              │
└─────────────────────────────────────────────────────────┘
```

### 优先级说明

**express.static 放在路由前面：**

```javascript
// 先检查静态文件
app.use(express.static(__dirname + '/static'));

// 再检查 API 路由
app.get('/api/items', getItems);
```

**好处：** 如果 `static` 文件夹里有个文件叫 `logo.png`，访问 `/logo.png` 会直接返回图片，不会走到后面的路由。

**注意：** 如果 `static` 里有个文件和 API 路径重名，优先返回静态文件。

---

## 疑问八：static 文件夹的典型用途

| 场景 | 文件示例 | URL 访问 |
|------|---------|---------|
| **用户上传的图片** | `static/uploads/avatar.jpg` | `/uploads/avatar.jpg` |
| **网站 Logo** | `static/logo.png` | `/logo.png` |
| **CSS 样式文件** | `static/css/style.css` | `/css/style.css` |
| **JavaScript 文件** | `static/js/app.js` | `/js/app.js` |
| **字体文件** | `static/fonts/icon.ttf` | `/fonts/icon.ttf` |

---

## 一句话总结

> **`express.static` 把 `static` 文件夹"变成"了网站的根目录，里面的文件可以直接通过 `http://localhost/文件名` 访问，不需要写 `/static`。**

---

## 类比理解

| 类比 | 说明 |
|------|------|
| **图书馆** | `static` 是书架，书可以直接借阅，不需要知道书架编号 |
| **酒店前台** | `static` 是行李寄存处，客人可以直接取行李 |
| **共享文件夹** | `static` 是共享文件夹，别人通过 \\计算机名\ 直接访问 |

**核心：`express.static` 把文件夹"共享"出来，别人直接访问里面的文件，不需要知道文件夹叫什么名字。**
