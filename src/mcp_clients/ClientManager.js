import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
// Note: WebSocket transport can also be imported if needed for remote nodes
// import { WebSocketClientTransport } from '@modelcontextprotocol/sdk/client/websocket.js';

/**
 * MCP Client Manager
 * 负责管理主控大脑与底层执行节点（如 Vision Server, GUI Node, Browser Node）的 MCP 连接。
 */
export class MCPClientManager {
    constructor() {
        this.clients = new Map(); // 存储所有的 MCP Client 实例
        this.availableTools = new Map(); // 缓存所有已注册的 Tools
    }

    /**
     * 连接到一个基于 stdio 的本地 MCP Server (如本地运行的 Python 脚本)
     * @param {string} serverName - 服务器别名 (如 'vision_engine', 'gui_node')
     * @param {string} command - 执行命令 (如 'python')
     * @param {string[]} args - 命令参数 (如 ['vision_server.py'])
     */
    async connectStdioServer(serverName, command, args) {
        console.log(`[MCP Client] 正在连接本地服务 [${serverName}]... (${command} ${args.join(' ')})`);
        
        try {
            const transport = new StdioClientTransport({
                command,
                args
            });

            const client = new Client({
                name: "picoclaw-orchestrator",
                version: "1.0.0"
            }, {
                capabilities: {
                    tools: {} // 声明我们支持调用 tools
                }
            });

            await client.connect(transport);
            console.log(`[MCP Client] 成功连接到 [${serverName}]`);

            // 获取该 server 提供的所有 tools
            const toolsResponse = await client.listTools();
            console.log(`[MCP Client] [${serverName}] 提供了 ${toolsResponse.tools.length} 个工具:`);
            
            toolsResponse.tools.forEach(tool => {
                console.log(`  - ${tool.name}: ${tool.description}`);
                // 将工具和它所属的 client 绑定，方便后续路由调用
                this.availableTools.set(tool.name, { client, serverName, toolDef: tool });
            });

            this.clients.set(serverName, client);
            return client;

        } catch (error) {
            console.error(`[MCP Client] 连接 [${serverName}] 失败:`, error);
            throw error;
        }
    }

    /**
     * 调用已注册的任何工具，大脑不需要知道这个工具在哪个具体的节点上，这里会自动路由
     * @param {string} toolName - 工具名称 (如 'gui_mouse_click')
     * @param {Object} args - 工具参数
     */
    async callTool(toolName, args = {}) {
        const toolInfo = this.availableTools.get(toolName);
        if (!toolInfo) {
            throw new Error(`[MCP Client] 未找到工具 [${toolName}]。请检查对应节点是否已连接。`);
        }

        console.log(`[MCP Client] 正在调用 [${toolInfo.serverName}] 的工具: ${toolName}`, args);
        
        try {
            const result = await toolInfo.client.callTool({
                name: toolName,
                arguments: args
            });
            return result;
        } catch (error) {
            console.error(`[MCP Client] 工具 [${toolName}] 执行失败:`, error);
            // 这里可以接入自愈逻辑 (Self-Correction) 的抛出
            throw error;
        }
    }

    /**
     * 获取当前系统可用的所有工具列表（供大模型做规划时使用）
     */
    getAllAvailableTools() {
        return Array.from(this.availableTools.values()).map(info => info.toolDef);
    }

    /**
     * 断开所有连接
     */
    async disconnectAll() {
        for (const [name, client] of this.clients.entries()) {
            console.log(`[MCP Client] 正在断开 [${name}]...`);
            // client.close() 或者对应的清理逻辑
        }
        this.clients.clear();
        this.availableTools.clear();
    }
}
