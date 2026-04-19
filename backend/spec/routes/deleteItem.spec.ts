import * as db from '../../src/persistence';
import deleteItem from '../../src/routes/deleteItem';
import { Request, Response } from 'express';
import { TodoItem } from '../../src/types';

const ITEM: Partial<TodoItem> = { id: '12345' };

jest.mock('../../src/persistence', () => ({
    removeItem: jest.fn(),
    getItem: jest.fn(),
}));

test('it removes item correctly', async () => {
    const req = { params: { id: '12345' } } as unknown as Request;
    const res = { sendStatus: jest.fn() } as unknown as Response;

    await deleteItem(req, res);

    expect((db.removeItem as jest.Mock).mock.calls.length).toBe(1);
    expect((db.removeItem as jest.Mock).mock.calls[0][0]).toBe(req.params.id);
    expect((res.sendStatus as jest.Mock).mock.calls[0].length).toBe(1);
    expect((res.sendStatus as jest.Mock).mock.calls[0][0]).toBe(200);
});
