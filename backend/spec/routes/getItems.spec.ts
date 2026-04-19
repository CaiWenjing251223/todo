import * as db from '../../src/persistence';
import getItems from '../../src/routes/getItems';
import { Request, Response } from 'express';
import { TodoItem } from '../../src/types';

const ITEMS: TodoItem[] = [{ id: '12345', name: 'Test', completed: false }];

jest.mock('../../src/persistence', () => ({
    getItems: jest.fn(),
}));

test('it gets items correctly', async () => {
    const req = {} as Request;
    const res = { send: jest.fn() } as unknown as Response;

    (db.getItems as jest.Mock).mockReturnValue(Promise.resolve(ITEMS));

    await getItems(req, res);

    expect((db.getItems as jest.Mock).mock.calls.length).toBe(1);
    expect((res.send as jest.Mock).mock.calls[0].length).toBe(1);
    expect((res.send as jest.Mock).mock.calls[0][0]).toEqual(ITEMS);
});
