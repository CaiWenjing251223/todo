import { Request, Response } from 'express';
import * as db from '../persistence';
import { TodoItem } from '../types';

/**
 * 更新待办事项
 * PUT /api/items/:id
 */
export default async (req: Request, res: Response): Promise<void> => {
    const updateData: Partial<TodoItem> = {
        name: req.body.name,
        completed: req.body.completed,
    }; 

    await db.updateItem(req.params.id as string, updateData as TodoItem);
    const item = await db.getItem(req.params.id as string);

    if (!item) {
        res.status(404).send({ error: 'Item not found' });
        return;
    }

    res.send(item);
};
