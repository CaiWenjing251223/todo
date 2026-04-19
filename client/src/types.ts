/**
 * 前端共享类型定义
 * 这些类型与后端 types.ts 保持一致
 */

// 待办事项数据结构
export interface TodoItem {
    id: string;
    name: string;
    completed: boolean;
}

// 创建待办事项的请求体
export interface CreateItemBody {
    name: string;
}

// API 响应类型
export interface ApiResponse<T> {
    data?: T;
    error?: string;
}
