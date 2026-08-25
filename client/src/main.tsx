import React from 'react';//从 react 包导入 React 对象。
import ReactDOM from 'react-dom/client';//从 react-dom/client 导入 ReactDOM。
/**
 * /client 后缀表示这是 React 18 的新渲染方式。
 * react = 核心功能（组件、状态等）
 * react-dom = 专门负责把 React 渲染到浏览器 DOM
 * React = 设计图纸
 * ReactDOM = 施工队（把图纸变成真实网页）
 */
import App from './App';//从当前目录的 App.tsx 文件导入 App 组件。
import './index.scss';//没有 from = 不需要导出内容，只需要执行这个文件,.scss = Sass 样式文件（CSS 的增强版）
/**
 * 作用：
 * 定义全局样式（字体、颜色、布局等）
 * 导入后，样式会自动应用到整个应用
 */

/**
 * 应用入口文件
 * 将 React 应用挂载到 DOM 的 root 元素
 */
const rootElement = document.getElementById('root');//在 HTML 中找到 id="root" 的元素。找到种树的坑id为root的div
/**
 * 返回 <div id="root"></div>
 * document = 整个网页（DOM 树的根）
 * 这元素在哪？看 client/index.html的第14行
 * <div id="root"> = 一个空花盆
 * React = 种子和种植技术
 * main.tsx = 把种子种进花盆，让它长成大树的说明书

 */
if (!rootElement) {//如果没找到 root 元素，报错。
    throw new Error('Failed to find root element');
}

const root = ReactDOM.createRoot(rootElement);//把React根放进根元素div里(rootElement就是那个div的对象），创建一个React的"根对象"root，React的根对象root是 React 控制的入口
/**
 * 【疑问解答】这里的"根对象"是 React 的根对象吗？
 *
 * 是的！root 就是 React 根对象（React Root）。
 *
 * 区分两个概念：
 * - rootElement = DOM 元素（HTML 里的 <div id="root">，普通的网页元素）
 * - root = React 根对象（React 创建的对象，用来接管那个 div）
 *
 * 形象比喻：
 * - rootElement（div）= 空花盆（HTML 提供的容器）
 * - root（React Root）= 种植系统（React 创建的管理器）
 * - root.render(<App />) = 把种子（App 组件）种进花盆，让 React 接管里面的所有内容
 *
 * 作用：
 * 1. React 从这个 root 开始，控制整个 <div id="root"> 内部的所有内容
 * 2. 之后 div 里的任何变化都由 React 管理，不再是普通的 HTML
 * 3. 所有组件（App、TodoList 等）都是挂载在这个 root 下面的
 */
root.render(
    <React.StrictMode>
        <App /> 
    </React.StrictMode>,//把react组件接到react的根上
    /**
     * App = 导入的组件（第3行）
     * /> = 自闭合标签（组件不需要包裹内容时）
     */
);
/**
 * ReactDOM.createRoot(rootElement)
 * 创建一个 React 根节点，挂载到 rootElement
 * React 18 新特性：
 * 以前的 ReactDOM.render() 是同步渲染
 * createRoot() 支持并发渲染（性能更好）
 * .render(...)
 * 含义： 把 React 组件渲染到 DOM。
 * JSX 不是真正的 HTML
 * 编译后会变成 React.createElement 调用
 * 浏览器最终看到的是纯 JavaScript
 * 
 * <React.StrictMode>
 * 含义： React 的严格模式组件。
 * 作用：
 * 检查潜在问题
 * 高亮不推荐的做法(就像学车时教练坐在旁边：- 发现你操作不规范会提醒- 但不会阻止你开车- 帮助你养成好习惯)
 * 只在开发模式生效
 */
