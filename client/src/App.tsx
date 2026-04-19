import React from 'react';
import Col from 'react-bootstrap/Col';
import Container from 'react-bootstrap/Container';
import Row from 'react-bootstrap/Row';
import { TodoListCard } from './components/TodoListCard';
import { Greeting } from './components/Greeting';
/**
 * 第 1-3 行：导入 Bootstrap 组件
 * react-bootstrap = 一个 UI 组件库
 * Container = 容器（页面外层包裹）
 * Row = 行（水平排列）
 * Col = 列（垂直分割）
 * Bootstrap 的网格系统就像表格：
 * Container（整张表）
    └── Row（一行）
        └── Col（一列）
            └── 内容
 */

/**
 * 第 4-5 行：导入我们自己的组件
 * 注意花括号 {}，这叫命名导入（之前讲过）。
 * 导入的是：
 * Greeting = 问候语组件（显示 "Hello world!"）
 * TodoListCard = 待办列表卡片（核心功能）
 */

/**
 * 应用主组件
 *
 * 布局结构：
 * - 居中显示
 * - 包含问候语和待办列表
 */
function App(): React.JSX.Element {//定义一个叫 App 的函数,返回值类型是 JSX 元素
    //JSX.Element表示这个函数返回一个 JSX(允许在js里写html) 标签，简单说：返回一段"类 HTML"的界面代码
    return (
        <Container>
            <Row>
                <Col md={{ offset: 3, span: 6 }}>
                    <Greeting />{/*为什么<Greeting />不放在<TodoListCard />里？因为欢迎语不属于待办列表，甚至与待办列表无关*/}
                    <TodoListCard />
                </Col>
            </Row>
        </Container>
    );
}

export default App;
/**
 * <Col md={{ offset: 3, span: 6 }}>
 * md:medium（中等屏幕）的缩写，响应式断点
 * offset: 3 左边空出 3 列的宽度
 * span: 6 内容占据 6 列的宽度，Bootstrap 把一行分成 12 列（像切蛋糕）
 * {{ }} 外层 {} 是 JSX 表达式，内层 {} 是 JavaScript 对象
 */