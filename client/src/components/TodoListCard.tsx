import { useCallback, useEffect, useState } from 'react';
import { AddItemForm } from './AddNewItemForm';
import { ItemDisplay } from './ItemDisplay';
import { TodoItem } from '../types';

/**
 * TodoListCard 组件
 *
 * 功能：
 * - 管理待办事项列表状态
 * - 从后端加载数据
 * - 处理新增、更新、删除操作
 * - 协调子组件之间的通信
 */
export function TodoListCard() {// ← 这是父组件（当前组件）
    // 待办事项列表状态（null 表示正在加载）
    const [items, setItems] = useState<TodoItem[] | null>(null);

    /**
     * 组件挂载时：从后端加载待办事项列表
     */
    useEffect(() => {
        const fetchItems = async (): Promise<void> => {
            try {
                const response: Response = await fetch('/api/items');//fetch是同步请求异步响应，不会阻塞fetchItems外后边的代码执行,await 会阻塞它自己所在函数

                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }

                const data: TodoItem[] = await response.json();
                setItems(data);//"通知 React 去更新"，不是直接给 items 赋值。React 收到通知后，在下次渲染时让 items 等于 data。
            } catch (error) {
                console.error('Failed to fetch items:', error);
            }
        };

        fetchItems();
    }, []);//因为 []，只执行一次

    
    /**
     * 添加新待办事项到列表
     * 使用 useCallback 优化性能，避免不必要的重渲染
     *
     * 【useCallback 概念解析】
     * ┌─────────────────────┬─────────────────────────────────────┐
     * │ 概念                │ 说明                                │
     * ├─────────────────────┼─────────────────────────────────────┤
     * │ useCallback         │ React 提供的一个 Hook（工具函数）   │
     * │ (newItem) => {...}  │ 内部箭头函数（真正要被缓存的函数）  │
     * │ onNewItem           │ 存储的是 useCallback 返回的值，     │
     * │                     │ 也就是内部箭头函数的地址            │
     * └─────────────────────┴─────────────────────────────────────┘
     *
     * 注意：onNewItem 是内部箭头函数的地址，不是 useCallback 本身的地址！
     * useCallback 是一个"包装器工具"，它返回内部箭头函数的地址。
     */
    const onNewItem = useCallback(// ← 父组件定义的函数
        (newItem: TodoItem): void => {//newItem这个参数需要从子组件传过来
            if (items === null) return;
            setItems([...items, newItem]);//从子组件接收到了newItem，重新设置items，items的状态变化了或导致其useState所在的函数重新执行
        },
        [items],//items是依赖数组，只有items变化时，onNewItem的地址才发生变化，这个onNewItem是要传给子组件的对象，函数也是对象（引用类型）
    );
    /**
     * 渲染时发生的事情：
     * 检查 [items] 变化了吗？
     *            ↓
     * 变了 → 创建新的函数对象（新地址 0xBBB）
     * 函数体里的代码不会执行！
     * 只是"准备好"这个函数，等待被调用
     *            ↓
     * 没变 → 返回旧的函数对象（旧地址 0xAAA）
     */


    /**
     * 更新待办事项
     */
    const onItemUpdate = useCallback(
        (updatedItem: TodoItem): void => {
            if (items === null) return;

            const index = items.findIndex((i) => i.id === updatedItem.id);
            if (index === -1) return;

            setItems([
                ...items.slice(0, index),
                updatedItem,
                ...items.slice(index + 1),
            ]);
        },
        [items],
    );

    /**
     * 删除待办事项
     */
    const onItemRemoval = useCallback(
        (removedItem: TodoItem): void => {
            if (items === null) return;

            setItems(items.filter((i) => i.id !== removedItem.id));
        },
        [items],
    );

    // 加载中状态
    if (items === null) {
        return <div className="text-center">Loading...</div>;
    }

    return (
        <>
            {/* 添加表单 */}
            <AddItemForm onNewItem={onNewItem} />{/*onNewItem是从子组件传过来的一个接口中的函数，父传值给子，类型恰好匹配，这不是数据流*/}
            {/**父组件把onNewItem函数传给子组件去接收item来更新items*/}
            {/* 空列表提示 */}
            {/* 【Q: 这段代码什么意思？】 */}
            {/* 【A: 条件渲染：当列表为空时显示提示文字】 */}
            {/* 【A: 逻辑：items.length === 0 ? 显示<p> : 不显示】 */}
            {/* 【等价于：if (items.length === 0) return <p>...</p>】 */}
            {items.length === 0 && (
                <p className="text-center">No items yet! Add one above!</p>
            )}

            {/* 待办事项列表 */}
            {items.map((item) => (
                <ItemDisplay
                    key={item.id}
                    item={item}
                    onItemUpdate={onItemUpdate}
                    onItemRemoval={onItemRemoval}
                />
            ))}
        </>
    );
}

export default TodoListCard;
