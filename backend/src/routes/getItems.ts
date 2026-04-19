import { Request, Response } from 'express';
import * as db from '../persistence';
import { TodoItem } from '../types';

/**
 * 获取所有待办事项
 * GET /api/items
 */
export default async (req: Request, res: Response<TodoItem[]>): Promise<void> => {
    const items = await db.getItems();
    res.send(items);
};
