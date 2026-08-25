import express from 'express';//导入 express 框架，这是 Node.js 的 Web 服务器框架。
import type { Application } from 'express';//从 express 导入 Application 类型（TypeScript 用）。
import { init, teardown } from './persistence/index';//从 ./persistence/index 导入 init 和 teardown，这两个是数据库初始化和关闭的函数。
import getGreeting from './routes/getGreeting';//
import getItems from './routes/getItems';
import addItem from './routes/addItem';
import updateItem from './routes/updateItem';
import deleteItem from './routes/deleteItem';

const app: Application = express();
/**
 * 【疑问解答】const app: Application = express() 详解
 *
 * 1. express() 是什么？
 *    - express 是一个 Node.js 的 Web 服务器框架
 *    - express() 调用后会创建一个服务器应用实例
 *
 * 2. const app 是什么？
 *    - 用变量 app 保存这个服务器实例
 *    - app 是后端服务器的"指挥中心"
 *
 * 3. : Application 是什么？
 *    - TypeScript 的类型注解
 *    - 表示 app 是一个 Express 的 Application 类型
 *
 * 4. 类比理解
 *    - express() = 开一家餐厅（创建服务器）
 *    - app = 餐厅经理（服务器引用）
 *    - app.get(...) = 设置菜单（注册路由）
 *    - app.listen(3000) = 开门营业（监听端口）
 *
 * 5. 之后代码中 app 的用途
 *    - app.get('/api/items', ...) = 注册 GET 路由
 *    - app.post('/api/items', ...) = 注册 POST 路由
 *    - app.use(...) = 注册中间件
 *    - app.listen(3000) = 启动服务器，开始接收请求
 */

// 中间件：解析 JSON 请求体
app.use(express.json());//把请求体的JSON字符串转成javascript对象
// 中间件：解析 JSON 请求体
/**
 * 作用：把请求体中的 JSON 字符串转成 JavaScript 对象
 * 条件：请求头 Content-Type 必须是 application/json
 * 结果：解析后的对象存到 req.body 中
 * 适用：POST、PUT、PATCH 等有请求体的请求
 */


// 中间件：提供静态文件
app.use(express.static(__dirname + '/static'));
//__dirname:当前文件所在目录，拼接路径'/static'
//中间件的作用是：当请求的 URL 路径匹配 static 目录下的某个文件时，直接返回该文件的内容作为响应。
//static 目录可能用于存放前端打包后的静态文件（如 index.html、.js、.css），或者空白占位。 .gitkeep 只是一个占位符，确保目录被 Git 保留，实际部署后不会被正常用户请求到。

// 路由定义
app.get('/api/greeting', getGreeting);
app.get('/api/items', getItems);
app.post('/api/items', addItem);
app.put('/api/items/:id', updateItem);
app.delete('/api/items/:id', deleteItem);

// 初始化数据库并启动服务器
init().then(() => {
        app.listen(3000, () => {
            console.log('Listening on port 3000');
        });
    })
    .catch((err: Error) => {
        console.error('Failed to initialize database:', err);
        process.exit(1);
    });

// 优雅关闭处理
const gracefulShutdown = (): void => {
    teardown()
        .catch(() => {})
        .then(() => process.exit());
};

process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);
process.on('SIGUSR2', gracefulShutdown); // Sent by nodemon

