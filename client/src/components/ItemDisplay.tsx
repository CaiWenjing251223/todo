import Container from 'react-bootstrap/Container';
import Row from 'react-bootstrap/Row';
import Col from 'react-bootstrap/Col';
import Button from 'react-bootstrap/Button';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTrash } from '@fortawesome/free-solid-svg-icons/faTrash';
import { faCheckSquare, faSquare } from '@fortawesome/free-regular-svg-icons';
import './ItemDisplay.scss';
import { TodoItem } from '../types';
import { memo } from 'react';

/**
 * ItemDisplay 组件 Props 类型
 */
interface ItemDisplayProps {
    /** 待办事项数据 */
    item: TodoItem;
    /** 当事项更新时的回调 */
    onItemUpdate: (item: TodoItem) => void;
    /** 当事项删除时的回调 */
    onItemRemoval: (item: TodoItem) => void;
}

/**
 * 单个待办事项展示组件
 *
 * 功能：
 * - 显示待办事项名称
 * - 切换完成/未完成状态
 * - 删除待办事项
 */
export const ItemDisplay = memo( function ItemDisplay({ item, onItemUpdate, onItemRemoval }: ItemDisplayProps) {
    //当 item 对象本身（引用）没有变化，且 onItemUpdate、onItemRemoval 地址不变时，组件将跳过渲染。
    /**
     * 切换完成状态
     */
    const toggleCompletion = async (): Promise<void> => {
        const options: RequestInit = {
                method: 'PUT',
                body: JSON.stringify({
                    name: item.name,
                    completed: !item.completed,
                }),
                headers: { 'Content-Type': 'application/json' },
            }
        try {
            const response: Response = await fetch(`/api/items/${item.id}`, options);

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const updatedItem: TodoItem = await response.json();
            onItemUpdate(updatedItem);
        } catch (error) {
            console.error('Failed to update item:', error);
        }
    };

    /**
     * 删除待办事项
     */
    const removeItem = async (): Promise<void> => {
        try {
            const response: Response = await fetch(`/api/items/${item.id}`, {
                method: 'DELETE',
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            onItemRemoval(item);
        } catch (error) {
            console.error('Failed to remove item:', error);
        }
    };

    return (
        <Container fluid className={`item ${item.completed ? 'completed' : ''}`}>
            <Row>
                {/* 完成状态切换按钮 */}
                <Col xs={2} className="text-center">
                    <Button
                        className="toggles"
                        size="sm"
                        variant="link"
                        onClick={toggleCompletion}
                        aria-label={
                            item.completed
                                ? 'Mark item as incomplete'
                                : 'Mark item as complete'
                        }
                    >
                        <FontAwesomeIcon
                            icon={(item.completed ? faCheckSquare : faSquare) as any}
                        />
                    </Button>
                </Col>

                {/* 待办事项名称 */}
                <Col xs={8} className="name">
                    {item.name}
                </Col>

                {/* 删除按钮 */}
                <Col xs={2} className="text-center remove">
                    <Button
                        size="sm"
                        variant="link"
                        onClick={removeItem}
                        aria-label="Remove Item"
                    >
                        <FontAwesomeIcon
                            icon={faTrash as any}
                            className="text-danger"
                        />
                    </Button>
                </Col>
            </Row>
        </Container>
    );
}
);

export default ItemDisplay;
