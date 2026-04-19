/**
 * 项目级类型声明文件
 * 为没有官方类型定义的包提供 TypeScript 支持
 */

/**
 * wait-port 模块类型声明
 * 用于等待指定端口可用的工具函数
 */
declare module 'wait-port' {
    interface WaitPortOptions {
        /** 主机地址，默认为 localhost */
        host?: string;
        /** 端口号，必需 */
        port: number;
        /** 超时时间（毫秒），默认为 0（无限等待） */
        timeout?: number;
        /** 是否等待 DNS 解析完成 */
        waitForDns?: boolean;
    }

    /**
     * 等待指定端口可用
     * @param options 配置选项
     * @returns 成功返回 true，超时返回 false
     */
    function waitPort(options: WaitPortOptions): Promise<boolean>;

    export default waitPort;
}
