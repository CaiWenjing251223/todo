import { Request, Response } from 'express';
import * as db from '../persistence';

/**
 * 删除待办事项
 * DELETE /api/items/:id
 */
export default async (req: Request, res: Response): Promise<void> => {
    await db.removeItem(req.params.id as string);
    res.sendStatus(200);
};