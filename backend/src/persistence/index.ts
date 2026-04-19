/**
 * 数据库入口文件
 * 根据环境变量选择使用 MySQL 或 SQLite
 *
 * process.env.MYSQL_HOST
 * process:    Node.js 全局进程对象，表示当前进程
 * process.env：包含所有环境变量的对象
 * MYSQL_HOST：具体的变量名（这是自定义的）
 * 环境变量 = 程序外部的配置信息，不写在代码里，写在运行环境中。
 */

import { Database } from '../types';

// 根据环境变量动态选择数据库实现
const db: Database = process.env.MYSQL_HOST
    ? require('./mysql')
    : require('./sqlite');

// ES Module 默认导出
export default db;
 
// 也可以命名导出，方便解构导入
export const { init, teardown, getItems, getItem, storeItem, updateItem, removeItem } = db;
