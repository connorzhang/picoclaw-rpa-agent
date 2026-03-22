import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { chromium } from "playwright";

const server = new Server({
    name: "Browser_Automation_Node",
    version: "1.0.0"
}, {
    capabilities: {
        tools: {}
    }
});

// 全局浏览器实例
let browser = null;
let page = null;

async function ensureBrowser() {
    if (!browser) {
        browser = await chromium.launch({ headless: false }); // 方便观察，生产环境可改为 true
        page = await browser.newPage();
    }
    return page;
}

// 注册工具列表
server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
        tools: [
            {
                name: "browser_navigate",
                description: "在浏览器中打开指定的 URL。",
                inputSchema: {
                    type: "object",
                    properties: {
                        url: { type: "string" }
                    },
                    required: ["url"]
                }
            },
            {
                name: "browser_click_element",
                description: "通过 CSS Selector 精准点击网页元素，无需知道屏幕坐标。",
                inputSchema: {
                    type: "object",
                    properties: {
                        selector: { type: "string", description: "CSS Selector, 如 '#login-btn' 或 '.submit'" }
                    },
                    required: ["selector"]
                }
            },
            {
                name: "browser_fill_input",
                description: "向网页输入框注入文本。",
                inputSchema: {
                    type: "object",
                    properties: {
                        selector: { type: "string" },
                        text: { type: "string" }
                    },
                    required: ["selector", "text"]
                }
            }
        ]
    };
});

// 处理工具调用
server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    const p = await ensureBrowser();

    try {
        if (name === "browser_navigate") {
            await p.goto(args.url, { waitUntil: 'networkidle' });
            return { content: [{ type: "text", text: `Successfully navigated to ${args.url}` }] };
        } 
        
        else if (name === "browser_click_element") {
            await p.click(args.selector);
            return { content: [{ type: "text", text: `Successfully clicked element: ${args.selector}` }] };
        }
        
        else if (name === "browser_fill_input") {
            await p.fill(args.selector, args.text);
            return { content: [{ type: "text", text: `Successfully filled '${args.text}' into ${args.selector}` }] };
        }
        
        else {
            throw new Error(`Unknown tool: ${name}`);
        }
    } catch (error) {
        return { 
            content: [{ type: "text", text: `Error executing ${name}: ${error.message}` }],
            isError: true
        };
    }
});

// 启动服务器
async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("Browser MCP Server running on stdio"); // stdio server 必须把日志打到 stderr
}

main().catch(console.error);
