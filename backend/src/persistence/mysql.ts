import waitPort from 'wait-port';
import fs from 'fs';
import mysql from 'mysql2';
import { TodoItem } from '../types';

// 环境变量类型定义
const {
    MYSQL_HOST: HOST,
    MYSQL_HOST_FILE: HOST_FILE,
    MYSQL_USER: USER,
    MYSQL_USER_FILE: USER_FILE,
    MYSQL_PASSWORD: PASSWORD,
    MYSQL_PASSWORD_FILE: PASSWORD_FILE,
    MYSQL_DB: DB,
    MYSQL_DB_FILE: DB_FILE,
} = process.env as {
    MYSQL_HOST?: string;
    MYSQL_HOST_FILE?: string;
    MYSQL_USER?: string;
    MYSQL_USER_FILE?: string;
    MYSQL_PASSWORD?: string;
    MYSQL_PASSWORD_FILE?: string;
    MYSQL_DB?: string;
    MYSQL_DB_FILE?: string;
};

// MySQL 连接池
let pool: mysql.Pool;

/**
 * 初始化数据库连接
 * 等待 MySQL 端口可用，然后创建连接池并初始化表结构
 */
export async function init(): Promise<void> {
    const host = HOST_FILE ? fs.readFileSync(HOST_FILE, 'utf8') : HOST;
    const user = USER_FILE ? fs.readFileSync(USER_FILE, 'utf8') : USER;
    const password = PASSWORD_FILE ? fs.readFileSync(PASSWORD_FILE, 'utf8') : PASSWORD;
    const database = DB_FILE ? fs.readFileSync(DB_FILE, 'utf8') : DB;

    // 等待 MySQL 服务就绪
    await waitPort({
        host: host || 'mysql',//如果host有值就用它，否则用mysql
        port: 3306,
        timeout: 10000,
        waitForDns: true,
    });
    // 这一步只是"探测"，看 MySQL 是否可连接，不创建任何连接

    // 创建连接池
    pool = mysql.createPool({
        connectionLimit: 5,
        host: host || 'mysql',
        user: user || 'root',
        password: password || 'secret',
        database: database || 'todos',
        charset: 'utf8mb4',
    });

    // 初始化表结构
    // 【Q: 为什么要 return new Promise?】
    // 【A: mysql2 默认是回调风格，需要用 Promise 包装才能用 async/await】
    // 【A: 让外部可以用 await init() 等待初始化完成】
    return new Promise<void>((resolve, reject) => {
        // 【Q: resolve 和 reject 是什么?】
        // 【A: Promise 的两个"遥控器"，resolve()表示成功，reject()表示失败】
        // 【A: 外部 await 时会暂停，直到 resolve 或 reject 被调用】

        pool.query(
            // 【Q: 这条 SQL 什么意思?】
            // 【A: CREATE TABLE = 创建表】
            // 【A: IF NOT EXISTS = 如果表已存在则跳过，避免重复创建报错】
            // 【A: todo_items = 表名：待办事项】
            // 【A: id varchar(36) = ID字段，字符串类型，长度36（存 UUID）】
            // 【A: name varchar(255) = 名称字段，最大255字符】
            // 【A: completed boolean = 完成状态，布尔值（true/false）】
            // 【A: DEFAULT CHARSET utf8mb4 = 默认字符集，支持中文和 emoji】
            'CREATE TABLE IF NOT EXISTS todo_items (id varchar(36), name varchar(255), completed boolean) DEFAULT CHARSET utf8mb4',

            // 【Q: (err) => 是什么?】
            // 【A: 回调函数，SQL 执行完后会被调用】
            // 【A: CREATE TABLE 不返回数据，所以只有 err 参数，没有 results】
            (err) => {
                // 【Q: if (err) return reject(err) 什么意思?】
                // 【A: 如果出错，调用 reject 告诉 Promise 失败了】
                // 【A: 外部 try/catch 能捕获这个错误】
                // 【A: return 是为了停止继续执行后面的代码】
                if (err) return reject(err);

                // 【Q: 为什么先 reject 再 console.log?】
                // 【A: 有错误时 return reject 直接结束了，不会执行到这里】
                // 【A: 能执行到这里说明没有错误，SQL 执行成功了】
                console.log(`Connected to mysql db at host ${HOST}`);

                // 【Q: resolve() 是干什么的?】
                // 【A: 标记 Promise 为"已完成"】
                // 【A: 告诉外部 await init() 的地方：可以继续执行了】
                // 【A: 这里不传参数因为 Promise<void> 表示不返回数据】
                resolve();
               
            },
        );
    });
}

/**
 * 关闭数据库连接
 */
export async function teardown(): Promise<void> {//返回值是Promise<void>
    return new Promise<void>((resolve, reject) => {//在这里new一个返回值Promise<void>
        //resolve对应Promise的fulfilled状态，reject对应promise的rejected状态
        pool.end((err) => {
            if (err) reject(err);
            else resolve();
        });
    });
}


/**
 * 获取所有待办事项
 */
export async function getItems(): Promise<TodoItem[]> {
    return new Promise<TodoItem[]>((resolve, reject) => {
        pool.query('SELECT * FROM todo_items', (err, rows: any[]) => {
            if (err) return reject(err);
            resolve(
                rows.map((item) => ({  // 【Q: map 是什么？】
                    // 【A: map 是数组方法，遍历每个元素并返回新数组】
                    // 【A: 原始数组不变，产生一个新数组】

                    // 【Q: item 是谁规定的？为什么是一行数据？】
                    // 【A: item 是参数名，可以随便叫（row/data 都可以）】
                    // 【A: 因为 rows 是数据库返回的数组，每个元素就是一行数据】
                    // 【A: 比如：{ id: 'xxx', name: '买牛奶', completed: 1 }】

                    id: item.id,      // 【直接复制 id 字段】
                    name: item.name,  // 【直接复制 name 字段】

                    // 【Q: 为什么要 item.completed === 1？】
                    // 【A: 数据库用 1/0 表示布尔值（1=true, 0=false）】
                    // 【A: JavaScript 前端需要 true/false 布尔值】
                    // 【A: 这行把 1/0 转换成 true/false】

                    // 【Q: 为什么这句代码能把 1/0 转成 true/false？】
                    // 【A: === 是比较运算符，返回结果就是布尔值 true/false】
                    // 【A: 当 item.completed 是 1 时：1 === 1 → true】
                    // 【A: 当 item.completed 是 0 时：0 === 1 → false】
                    // 【对比：item.completed = 1; completed = (1 === 1) = true】
                    // 【对比：item.completed = 0; completed = (0 === 1) = false】
                    completed: item.completed === 1,
                })),  // 【整体效果：把数据库格式转换成前端需要的格式】
            );
        });
    });
}

/**
 * 获取单个待办事项
 */
export async function getItem(id: string): Promise<TodoItem | undefined> {
    return new Promise<TodoItem | undefined>((resolve, reject) => {
        pool.query('SELECT * FROM todo_items WHERE id=?', [id], (err, rows: any[]) => {
            if (err) return reject(err);
            if (rows.length === 0) return resolve(undefined);
            const item = rows[0];
            resolve({
                id: item.id,
                name: item.name,
                completed: item.completed === 1,
            });
        });
    });
}

/**
 * 存储新的待办事项
 */
export async function storeItem(item: TodoItem): Promise<void> {
    return new Promise<void>((resolve, reject) => {
        pool.query(
            'INSERT INTO todo_items (id, name, completed) VALUES (?, ?, ?)',
            [item.id, item.name, item.completed ? 1 : 0],
            (err) => {
                if (err) return reject(err);
                resolve();
            },
        );
    });
}

/**
 * 更新待办事项
 */
export async function updateItem(id: string, item: TodoItem): Promise<void> {
    return new Promise<void>((resolve, reject) => {
        pool.query(
            'UPDATE todo_items SET name=?, completed=? WHERE id=?',
            [item.name, item.completed ? 1 : 0, id],
            (err) => {
                if (err) return reject(err);
                resolve();
            },
        );
    });
}

/**
 * 删除待办事项
 */
export async function removeItem(id: string): Promise<void> {
    return new Promise<void>((resolve, reject) => {
        pool.query('DELETE FROM todo_items WHERE id = ?', [id], (err) => {
            if (err) return reject(err);
            resolve();
        });
    });
}
