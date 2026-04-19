import { Request, Response } from 'express';
import { v4 as uuid } from 'uuid';// uuid 是第三方库，不是 JavaScript 自带的。用来生成几乎不可能重复的唯一标识符，作为数据库记录的 ID。
import * as db from '../persistence';
import { TodoItem } from '../types';

/**
 * 添加新的待办事项
 * POST /api/items
 */
export default async (req: Request, res: Response): Promise<void> => {
       // req = request（请求对象），包含前端发来的所有数据
       // res = response（响应对象），用于返回数据给前端
    const item: TodoItem = {
        id: uuid(),// ← 后端生成唯一 ID！,生成全局唯一 ID
        name: req.body.name,// ← "买牛奶"（从前端 body 取出）
        completed: false,// ← 默认未完成
    };

    await db.storeItem(item);// ← 存入数据库
    res.status(201).send(item);// ← 返回完整对象给前端
};
