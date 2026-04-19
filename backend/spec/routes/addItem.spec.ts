import * as db from '../../src/persistence';
import addItem from '../../src/routes/addItem';
import { v4 as uuid } from 'uuid';
import { Request, Response } from 'express';
import { TodoItem } from '../../src/types';

const ITEM: Partial<TodoItem> = { id: '12345' };

jest.mock('uuid', () => ({ v4: jest.fn() }));

jest.mock('../../src/persistence', () => ({
    removeItem: jest.fn(),
    storeItem: jest.fn(),
    getItem: jest.fn(),
}));

test('it stores item correctly', async () => {
    const id = 'something-not-a-uuid';
    const name = 'A sample item';
    const req = { body: { name } } as Request;
    const res = { send: jest.fn() } as unknown as Response;

    (uuid as jest.Mock).mockReturnValue(id);

    await addItem(req, res);

    const expectedItem: TodoItem = { id, name, completed: false };

    expect((db.storeItem as jest.Mock).mock.calls.length).toBe(1);
    expect((db.storeItem as jest.Mock).mock.calls[0][0]).toEqual(expectedItem);
    expect((res.send as jest.Mock).mock.calls[0].length).toBe(1);
    expect((res.send as jest.Mock).mock.calls[0][0]).toEqual(expectedItem);
});
