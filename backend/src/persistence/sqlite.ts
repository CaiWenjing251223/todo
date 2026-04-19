import sqlite3 from 'sqlite3';
import fs from 'fs';
import { dirname } from 'path';
import { TodoItem, Database } from '../types';

const location = process.env.SQLITE_DB_LOCATION || '/etc/todos/todo.db';

let db: sqlite3.Database;

const sqliteDB: Database = {
    init(): Promise<void> {
        const dirName = dirname(location);
        if (!fs.existsSync(dirName)) {
            fs.mkdirSync(dirName, { recursive: true });
        }

        return new Promise((acc, rej) => {
            db = new (sqlite3.verbose().Database)(location, (err) => {
                if (err) return rej(err);

                if (process.env.NODE_ENV !== 'test')
                    console.log(`Using sqlite database at ${location}`);

                db.run(
                    'CREATE TABLE IF NOT EXISTS todo_items (id varchar(36), name varchar(255), completed boolean)',
                    (err) => {
                        if (err) return rej(err);
                        acc();
                    },
                );
            });
        });
    },

    teardown(): Promise<void> {
        return new Promise((acc, rej) => {
            db.close((err) => {
                if (err) rej(err);
                else acc();
            });
        });
    },

    getItems(): Promise<TodoItem[]> {
        return new Promise((acc, rej) => {
            db.all('SELECT * FROM todo_items', (err, rows: TodoItem[]) => {
                if (err) return rej(err);
                acc(
                    rows.map((item) =>
                        Object.assign({}, item, {
                            completed: item.completed === true,
                        }),
                    ),
                );
            });
        });
    },

    getItem(id: string): Promise<TodoItem | undefined> {
        return new Promise((acc, rej) => {
            db.all('SELECT * FROM todo_items WHERE id=?', [id], (err, rows: TodoItem[]) => {
                if (err) return rej(err);
                acc(
                    rows.map((item) =>
                        Object.assign({}, item, {
                            completed: item.completed === true,
                        }),
                    )[0],
                );
            });
        });
    },

    storeItem(item: TodoItem): Promise<void> {
        return new Promise((acc, rej) => {
            db.run(
                'INSERT INTO todo_items (id, name, completed) VALUES (?, ?, ?)',
                [item.id, item.name, item.completed ? 1 : 0],
                (err) => {
                    if (err) return rej(err);
                    acc();
                },
            );
        });
    },

    updateItem(id: string, item: TodoItem): Promise<void> {
        return new Promise((acc, rej) => {
            db.run(
                'UPDATE todo_items SET name=?, completed=? WHERE id = ?',
                [item.name, item.completed ? 1 : 0, id],
                (err) => {
                    if (err) return rej(err);
                    acc();
                },
            );
        });
    },

    removeItem(id: string): Promise<void> {
        return new Promise((acc, rej) => {
            db.run('DELETE FROM todo_items WHERE id = ?', [id], (err) => {
                if (err) return rej(err);
                acc();
            });
        });
    },
};

export default sqliteDB;
