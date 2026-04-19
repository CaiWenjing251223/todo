# Bootstrap 详解

## 疑问：Bootstrap 是什么？是 React 里边的吗？

**答案：Bootstrap 不是 React 的，它是一个独立的 CSS 框架。**

---

## 1. Bootstrap 是什么

**Bootstrap = 前端 UI 框架**

### 提供什么

| 功能 | 说明 | 例子 |
|------|------|------|
| **现成样式** | 按钮、表格、卡片等好看的样子 | 蓝色主按钮、红色危险按钮 |
| **响应式布局** | 手机、平板、电脑自动适配 | 手机上堆叠，电脑上并排 |
| **组件库** | 导航栏、模态框、轮播图等 | 点击弹出的对话框 |
| **网格系统** | 把页面分成 12 列进行排版 | 左边 3 列，右边 9 列 |

### 官网

- **官方网站：** https://getbootstrap.com
- **版本：** 目前最新是 Bootstrap 5

---

## 2. Bootstrap  vs  react-bootstrap

### 普通 Bootstrap（原生 HTML/CSS）

```html
<!-- 普通 HTML 中使用 Bootstrap -->
<!DOCTYPE html>
<html>
<head>
    <link rel="stylesheet" href="bootstrap.css">
</head>
<body>
    <div class="container">
        <div class="row">
            <div class="col-md-6">
                <button class="btn btn-primary">点击我</button>
            </div>
        </div>
    </div>
</body>
</html>
```

**特点：**
- 通过 `class` 属性应用样式
- 需要自己写 HTML 结构
- 交互功能需要写 JavaScript

---

### react-bootstrap（React 封装版）

本项目使用的是 **react-bootstrap**，它是把 Bootstrap **封装成 React 组件**的版本。

```tsx
// React 中使用 react-bootstrap
import Container from 'react-bootstrap/Container';
import Row from 'react-bootstrap/Row';
import Col from 'react-bootstrap/Col';
import Button from 'react-bootstrap/Button';

function App() {
    return (
        <Container>
            <Row>
                <Col md={6}>
                    <Button variant="primary">点击我</Button>
                </Col>
            </Row>
        </Container>
    );
}
```

**特点：**
- 通过组件使用（大写的标签）
- 属性直接用驼峰命名（`className` 而不是 `class`）
- 内置 React 状态管理（如按钮的加载状态）
- 更符合 React 的开发习惯

---

## 3. 对比表格

| 特性 | 普通 Bootstrap | react-bootstrap |
|------|----------------|-----------------|
| **语法** | HTML + CSS | JSX + 组件 |
| **使用方式** | `class="btn btn-primary"` | `<Button variant="primary">` |
| **响应式** | 通过 CSS 类实现 | 通过组件属性实现 |
| **交互逻辑** | 需要自己写 JS | 内置在组件中 |
| **适合场景** | 任何网页项目 | 仅限 React 项目 |
| **安装方式** | 引入 CSS 文件 | `npm install react-bootstrap` |

---

## 4. 本项目中的使用

### 导入组件

```tsx
// App.tsx
import Col from 'react-bootstrap/Col';
import Container from 'react-bootstrap/Container';
import Row from 'react-bootstrap/Row';
```

### 网格系统布局

```tsx
<Container>     {/* 容器 - 页面的最外层包裹 */}
    <Row>       {/* 行 - 水平排列 */}
        <Col md={{ offset: 3, span: 6 }}>  {/* 列 - 垂直分割 */}
            <Greeting />
            <TodoListCard />
        </Col>
    </Row>
</Container>
```

### 网格系统详解

Bootstrap 把一行分成 **12 列**：

```
┌─────────────────────────────────────────────────────────────┐
│                        一行 (Row)                            │
├────────┬────────┬────────┬────────┬────────┬────────┬───────┤
│  Col 1 │  Col 2 │  Col 3 │  Col 4 │  Col 5 │  Col 6 │ ...   │
│  1/12  │  2/12  │  3/12  │  4/12  │  5/12  │  6/12  │       │
└────────┴────────┴────────┴────────┴────────┴────────┴───────┘
```

**本项目中的配置：**

```tsx
<Col md={{ offset: 3, span: 6 }}>
```

| 属性 | 含义 | 效果 |
|------|------|------|
| `md` | medium（中等屏幕）断点 | 在电脑/平板上生效 |
| `offset: 3` | 左边空出 3 列 | 向右偏移，实现居中 |
| `span: 6` | 占据 6 列 | 内容宽度占一半 |

**视觉效果：**

```
┌─────────────────────────────────────────────────────────────┐
│ 空3列 │        内容占据6列（居中）          │ 空3列 │
│       │                                     │       │
│       │   ┌─────────────────────────────┐   │       │
│       │   │     Greeting                │   │       │
│       │   │     TodoListCard            │   │       │
│       │   └─────────────────────────────┘   │       │
│       │                                     │       │
└───────┴─────────────────────────────────────┴───────┘
```

---

## 5. Bootstrap 只能有一行吗？

**当然不是！** Bootstrap 可以有**多行**，每行可以有自己的列布局。

### 多行示例

```tsx
<Container>
    {/* 第一行 - 头部 */}
    <Row>
        <Col md={12}>
            <Header />  {/* 占据整行 */}
        </Col>
    </Row>
    
    {/* 第二行 - 侧边栏 + 主内容 */}
    <Row>
        <Col md={3}>   {/* 左边 3 列 */}
            <Sidebar />
        </Col>
        <Col md={9}>   {/* 右边 9 列 */}
            <MainContent />
        </Col>
    </Row>
    
    {/* 第三行 - 底部 */}
    <Row>
        <Col md={12}>
            <Footer />  {/* 占据整行 */}
        </Col>
    </Row>
</Container>
```

### 视觉效果

```
┌─────────────────────────────────────────────────────────┐
│  Row 1                                                  │
│  ┌─────────────────────────────────────────────────┐   │
│  │              Header (12列)                      │   │
│  │                   网站标题                       │   │
│  └─────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│  Row 2                                                  │
│  ┌─────────────┐  ┌─────────────────────────────────┐  │
│  │  Sidebar    │  │      MainContent                │  │
│  │   (3列)     │  │         (9列)                   │  │
│  │             │  │                                 │  │
│  │  - 链接1    │  │   主要内容区域                  │  │
│  │  - 链接2    │  │                                 │  │
│  │  - 链接3    │  │                                 │  │
│  └─────────────┘  └─────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│  Row 3                                                  │
│  ┌─────────────────────────────────────────────────┐   │
│  │              Footer (12列)                      │   │
│  │              版权信息                           │   │
│  └─────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
```

### 每行独立计算 12 列

**关键点：每行的 12 列是独立计算的**

```tsx
<Container>
    {/* 第一行：两列布局 */}
    <Row>
        <Col md={6}>左半部分</Col>   {/* 6 + 6 = 12 */}
        <Col md={6}>右半部分</Col>
    </Row>
    
    {/* 第二行：三列布局（完全独立） */}
    <Row>
        <Col md={4}>左侧</Col>       {/* 4 + 4 + 4 = 12 */}
        <Col md={4}>中间</Col>
        <Col md={4}>右侧</Col>
    </Row>
    
    {/* 第三行：不等分 */}
    <Row>
        <Col md={3}>小列</Col>       {/* 3 + 9 = 12 */}
        <Col md={9}>大列</Col>
    </Row>
</Container>
```

### 一行可以放多个 Col

```tsx
<Row>
    <Col md={2}>1</Col>
    <Col md={2}>2</Col>
    <Col md={2}>3</Col>
    <Col md={2}>4</Col>
    <Col md={2}>5</Col>
    <Col md={2}>6</Col>   {/* 2×6 = 12 */}
</Row>
```

```
┌────┬────┬────┬────┬────┬────┐
│ 1  │ 2  │ 3  │ 4  │ 5  │ 6  │
│(2) │(2) │(2) │(2) │(2) │(2) │
└────┴────┴────┴────┴────┴────┘
```

### 一句话

> **Bootstrap 每行都是独立的 12 列系统，你可以有任意多行，每行可以有任意组合（只要不超过 12 列）。**

---

## 6. 其他类似框架

除了 Bootstrap，还有这些流行的 UI 框架：

| 框架 | 特点 | 适用 |
|------|------|------|
| **Ant Design** | 企业级设计，组件丰富 | 后台管理系统 |
| **Material UI (MUI)** | Google 的 Material Design 风格 | 现代化应用 |
| **Tailwind CSS** | 原子化 CSS，高度可定制 | 需要自定义设计的项目 |
| **Chakra UI** | 简单、模块化、可访问性好 | React 项目 |
| **Semantic UI** | 语义化类名，易读 | 快速原型 |

---

## 6. 一句话总结

> **Bootstrap 是通用的 CSS 框架，react-bootstrap 是专为 React 封装的版本。本项目使用 react-bootstrap 的网格系统实现页面居中布局。**

**通俗比喻：**

| 比喻 | 说明 |
|------|------|
| Bootstrap = 精装房的装修风格 | 提供现成的墙面、地板、灯具样式 |
| react-bootstrap = 适配 React 的智能家居版 | 不仅好看，还能和 React 的"智能系统"联动 |
| 普通 CSS = 毛坯房自己装修 | 从零开始设计一切 |
