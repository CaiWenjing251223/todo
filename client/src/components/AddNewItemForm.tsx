import { useState, FormEvent, ChangeEvent, memo } from 'react';
import Button from 'react-bootstrap/Button';
import Form from 'react-bootstrap/Form';
import InputGroup from 'react-bootstrap/InputGroup';
import { TodoItem } from '../types';

/**
 * 组件 Props 类型定义
 * 明确告诉 TypeScript：这个组件需要什么属性
 */
interface AddItemFormProps {
    /** 当新待办事项添加成功时的回调函数 */
    onNewItem: (item: TodoItem) => void;
}//跟父组件说：若果你想从我这里更新item，你必须传给我一个onNewItem函数，我会把新的item作为参数传给这个函数，这样你就知道要在web上渲染什么了。

/**
 * 添加待办事项表单组件
 *
 * 功能：
 * - 显示输入框和提交按钮
 * - 处理用户输入
 * - 调用 API 添加新待办
 * - 通知父组件更新列表
 */
/**
 * 使用 memo 包裹组件，实现性能优化：
 * - 当 props（onNewItem）的地址不变时，跳过组件重新渲染
 * - 配合父组件的 useCallback，可完全避免不必要的渲染
 * - 即使父组件 TodoListCard 重新渲染，只要 onNewItem 地址没变，此组件就不渲染
 */
/**
 * { onNewItem }: AddItemFormProps 语法解析：
 * - AddItemFormProps 是传入参数的整体类型（接口），规定必须有 onNewItem 属性
 * - { onNewItem } 是从参数对象中解构，直接取出 onNewItem 属性（函数地址）
 * - 冒号 : 是 TypeScript 的类型标注语法，表示"符合...类型"
 * - 整体含义：接收一个符合 AddItemFormProps 接口的对象，从中解构出 onNewItem
 *
 * 【两种写法对比】
 *
 * 写法1：原始写法（不解构）
 * function AddItemForm(props: AddItemFormProps) {
 *     // props 是完整对象，类型为 AddItemFormProps
 *     // 访问时需要 props.onNewItem
 *     console.log(props.onNewItem);  // 啰嗦
 *     props.onNewItem(item);         // 每次都要写 props.
 * }
 *
 * 写法2：解构写法（当前代码）
 * function AddItemForm({ onNewItem }: AddItemFormProps) {
 *     // 直接从 props 对象(AddItemFormProps类型的对象)中解构出 onNewItem 这个属性，也就是得到 onNewItem 函数的地址
 *     // 可以直接使用 onNewItem，不用写 props.
 *     console.log(onNewItem);   // 简洁
 *     onNewItem(item);          // 直接使用
 * }
 *
 * 【核心区别】
 * - 两者运行时拿到的都是同一个函数地址（0xAAA）
 * - 只是写法不同：一个用 props.onNewItem，一个直接用 onNewItem
 * - 解构写法更简洁，一眼就能看出组件需要什么 props
 */
export const AddItemForm = memo(function AddItemForm({ onNewItem }: AddItemFormProps) {
    // ===== 状态定义 =====
    //重点知识：组件内任何一个 useState 的状态变化，都会导致该组件函数重新执行（重新渲染）。
    //调用 setXxx → 该组件的 useState 记住新值 → 组件函数重新执行（重新渲染）→ 使用新状态生成新的 JSX
    //也就是说在AddItemForm里，newItem或者submitting发生了变化，AddItemForm就会重新执行
    // useState<类型>() 明确告诉 TS 这个状态的类型
    const [newItem, setNewItem] = useState<string>('');//定义状态，存储用户输入的内容
    const [submitting, setSubmitting] = useState<boolean>(false);

    /**
     * 提交新待办事项
     * @param e - 表单提交事件
     */
    // FormEvent<HTMLFormElement> 被划掉的原因：
    // VSCode 提示这个类型可以被 TypeScript 自动推断出来（从 onSubmit 的上下文）
    // 这不是错误！只是提示"可以省略"，但建议保留显式类型，代码更清晰可读
    const submitNewItem = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
        //注意区分函数定义与函数执行，newItem 变化 → AddItemForm 重新执行 → submitNewItem 被重新定义。
        // 但不会导致submitNewItem函数执行，也就不会fetch
        // 阻止表单默认提交行为（防止页面刷新）
        e.preventDefault();

        // 设置提交中状态（显示 "Adding..."，禁用按钮）
        setSubmitting(true);

        // 构造请求配置
        const options: RequestInit = {//RequestInit 是 TypeScript 内置的接口类型，用来描述 fetch 函数的第二个参数（配置对象）。用它可以让 VSCode 给你代码提示，写错了也会报错。
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            // body: 请求体（发送给后端的数据）
            // { name: newItem } 构造一个对象：属性名是 name，值是用户输入的内容（如 "买牛奶"）
            // JSON.stringify() 把 JS 对象转换成 JSON 字符串，因为 HTTP 只能传输文本
            // 最终格式：'{"name":"买牛奶"}'，后端通过 req.body.name 获取
            body: JSON.stringify({ name: newItem }),//JSON.stringify() 产生的是普通字符串,浏览器不知道它是 JSON，所以需要手动设置application/json
        };

        try {
            // 发送请求到后端
            const response: Response = await fetch('/api/items', options);

            // 检查响应是否成功
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            // 解析响应 JSON
            const item: TodoItem = await response.json();

            // 通知父组件有新数据
            onNewItem(item);//onNewItem是父组件传过来的函数，在这里被子组件调用执行，现在的item已经是后端处理后的item了
            /**
             * 调用父组件传来的函数onNewItem，把数据传回去！
             * <AddItemForm onNewItem={onNewItem} />父组件把onNewItem函数作为 props传给子组件
             * <AddItemForm onNewItem={onNewItem} />
             *                ↑_________↑
             *                   花括号包裹 = JavaScript 表达式
             *       传递的是变量 onNewItem 的值（函数地址）
             * <AddItemForm onNewItem=onNewItem />
             *                    ↑_________↑
             *                    没有花括号 = 纯文本字符串
             *                    传递的是字符串 "onNewItem"，不是变量！
             */

            // 重置表单状态
            setSubmitting(false);
            setNewItem('');
        } catch (error) {
            console.error('Failed to add item:', error);
            setSubmitting(false);
        }
    };

    /**
     * 处理输入框变化
     * @param e - 输入框变化事件
     */
    const handleInputChange = (e: ChangeEvent<HTMLInputElement>): void => {
        setNewItem(e.target.value);//更新前端输入框里newItem的值
    };

    return (
        /**
         * 使用 <Form> 而不是直接用 <InputGroup> 的原因：
         * 1. 语义化：告诉浏览器"这是一个表单"，便于屏幕阅读器识别
         * 2. onSubmit 事件：必须包裹在 <form> 元素内才能触发
         * 3. 回车提交：用户在输入框按回车会自动触发表单提交
         * 4. 可访问性：提供正确的键盘导航和表单验证
         * 5. 如果只用 <InputGroup>，按钮的 type="submit" 会失效，且无法回车提交
         */
        <Form onSubmit={submitNewItem}>{/*只有点击了提交按钮submitNewItem函数才会执行*/}
            {/* InputGroup 是输入框和提交按钮的包裹元素 */}
            <InputGroup className="mb-3">
                {/* 输入框 */}
                <Form.Control
                    value={newItem}//初始值是空字符串，用户输入时会更新这个值，输入框显示的内容由 newItem 决定
                    // onChange：输入框的"内容变化触发器"，是触发条件
                    // 触发时机：用户每输入/删除一个字符、粘贴内容时都会触发
                    // 执行流程：用户输入 → 触发 onChange → 执行 handleInputChange
                    // → 调用 setNewItem(e.target.value) → 更新 newItem 状态 → 输入框显示新值
                    onChange={handleInputChange}//onChange监听输入框输入的信息，把handleInputChange函数"注册"给 onChange，输入变化时才调用,就像你把电话号码留给别人，等有事儿的时候打给你。
                    type="text"
                    placeholder="New Item"
                    aria-label="New item"
                    disabled={submitting}
                />

                {/* 提交按钮 */}
                <Button
                    type="submit" //提交按钮（触发表单提交）
                    variant="success"
                    disabled={!newItem.length || submitting}
                    // 点击按钮在输入框中没有内容或正在提交时禁用
                >
                    {submitting ? 'Adding...' : 'Add Item'}
                </Button>
            </InputGroup>
        </Form>
    );
});

// 默认导出（可选）
export default AddItemForm;
