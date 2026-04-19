/**
 * 项目共享类型定义
 * 这些类型被后端和前端共享使用
 */

// 待办事项的数据结构
export interface TodoItem {
    id: string;
    name: string;
    completed: boolean;
}

// 数据库操作接口
export interface Database {
    init(): Promise<void>;
    teardown(): Promise<void>;
    getItems(): Promise<TodoItem[]>;
    getItem(id: string): Promise<TodoItem | undefined>;
    storeItem(item: TodoItem): Promise<void>;
    updateItem(id: string, item: TodoItem): Promise<void>;
    removeItem(id: string): Promise<void>;
}

// Express 请求体类型
export interface CreateItemBody {
    name: string;
}

// Express 响应类型（扩展）
export interface ItemResponse {
    id: string;
    name: string;
    completed: boolean;
}
