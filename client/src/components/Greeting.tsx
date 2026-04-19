import React, { useEffect, useState } from 'react';
/**
 * 这个组件展示了 React 最核心的两个概念：
 * 状态（State） 和 副作用（Effect）。
 * 这两个是最常用的：
 * useState = 让组件有"记忆"（记住数据）
 * useEffect = 让组件有"副作用"（发请求、操作 DOM 等）
 */


/**
 * 问候语组件
 *
 * 功能：
 * - 从后端获取问候语
 * - 显示在页面顶部
 */
export function Greeting(): React.ReactElement | null {
    const [greeting, setGreeting] = useState<string | null>(null);//状态类型：字符串或 null,初始值是 null
    useEffect(() => {
        const fetchGreeting = async (): Promise<void> => {
            try {
                const response: Response = await fetch('/api/greeting');
                /**
                 * 【疑问解答】fetch('/api/greeting') 详解
                 *
                 * 1. 这是一个相对路径请求
                 *    - 浏览器会自动拼上当前域名，变成 'http://localhost/api/greeting'
                 *
                 * 2. 请求流程
                 *    浏览器执行 fetch → 发出 HTTP 请求到 localhost:80/api/greeting
                 *                            ↓
                 *                        Traefik (proxy) 拦截
                 *                            ↓
                 *                        匹配路由规则：Host(`localhost`) && PathPrefix(`/api`)
                 *                            ↓
                 *                        转发到 backend 容器 :3000 端口
                 *
                 * 3. 为什么是 '/api/greeting' 而不是 'http://backend:3000/greeting'?
                 *    - 浏览器在 Docker 外，无法解析 'backend' 这个容器名
                 *    - 必须用浏览器能访问的地址（localhost）
                 *    - 经过 Traefik 路由转发到后端
                 *
                 * 4. 返回数据
                 *    - 后端返回 JSON: { "greeting": "Hello world!" }
                 *    - response.json() 解析成 JavaScript 对象
                 */

                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }

                const data: { greeting: string } = await response.json();
                setGreeting(data.greeting);
            } catch (error) {
                console.error('Failed to fetch greeting:', error);
            }
        };

        fetchGreeting();
    }, []);

    // 加载中不显示
    if (!greeting) return null;

    return <h1 className="text-center mb-5">{greeting}</h1>;
}

export default Greeting;
