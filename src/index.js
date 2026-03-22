import dotenv from 'dotenv';
import { MCPClientManager } from './mcp_clients/ClientManager.js';
// import { PicoClaw } from 'picoclaw'; // 稍后引入真实的 PicoClaw 包

dotenv.config();

console.log('🤖 PicoClaw-RPA Orchestrator is starting...');
console.log('------------------------------------------------');

// 使用原生 PicoClaw 框架来驱动 Agent
async function main() {
    console.log('Initializing modules:');
    
    // 1. 初始化我们写的 MCP 适配层（因为 PicoClaw 原生可能需要特定的 Tool 格式）
    const mcpManager = new MCPClientManager();
    console.log(' - [OK] MCP Client Manager');

    // 2. 初始化原生 PicoClaw Agent (伪代码，等待安装包)
    /*
    const agent = new PicoClaw({
        llm: {
            baseUrl: 'http://192.168.88.152:11434',
            model: 'qwen2.5:14b'
        },
        memory: {
            type: 'sqlite',
            path: './memory.sqlite'
        }
    });

    // 3. 将 MCP 工具注册进 PicoClaw
    agent.registerTools(mcpManager.getAllAvailableTools());
    
    console.log(' - [OK] PicoClaw Agent Loaded');
    */

    console.log('------------------------------------------------');
    console.log('Waiting for PicoClaw installation...\n');
}

main().catch(console.error);
