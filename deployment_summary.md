# PicoClaw RPA Agent 部署与架构全景日志

> 本文档详细记录了在 `192.168.88.152` 服务器上部署 PicoClaw 系统的**整体架构规划**、模块职责、数据流向以及完整的排错与配置过程，作为核心备忘录，方便在其他设备或环境中快速复现或继续开发。

---

## 🏗️ 核心架构规划 (前后端与 MCP 分离架构)

PicoClaw 在升级到 `v0.2.3` 之后，架构发生了重大变化，彻底走向了**服务化**与**标准化**。整个系统现在由三个核心层级组成：

### 1. 前端表现层 (User Interface Layer)
- **技术选型**: ChatGPT-Next-Web (或类似支持自定义 API 的开源面板)
- **部署方式**: 源码编译，由 `pm2` 进程守护 (`name: nextweb`)
- **运行端口**: `18789` (对外暴露给 Nginx 反向代理 `https://oc.rry.net`)
- **核心职责**: 纯粹的视图层。负责接收用户输入，渲染对话记录，并向后端的标准 OpenAI API 格式接口发送 HTTP 聊天请求。它**不包含**任何 RPA 逻辑。

### 2. API 网关与路由层 (API Gateway & Routing Layer)
- **核心组件**: PicoClaw `gateway` 模式 (`picoclaw gateway`)
- **部署方式**: Systemd 用户级服务守护 (`systemctl --user status picoclaw`)
- **运行端口**: `18790` (本地内部端口，前端面板通过该端口通信)
- **核心职责**: 
  - **大模型路由**: 接收前端发来的请求，根据任务类型（文本思考/视觉分析）自动路由给配置好的本地大模型 (如 `qwen2.5:14b`, `qwen2.5-vl`)。
  - **MCP 工具调度**: 分析大模型输出的 Tool Call 请求，通过 MCP (Model Context Protocol) 协议向底层的执行器发送指令。

### 3. 底层执行器层 (MCP Servers Layer)
- **核心组件**: 自定义的 MCP Servers (详见 `src/mcp_servers/`)
- **部署方式**: 由 PicoClaw Gateway 在启动时作为子进程自动拉起挂载。
- **核心职责**: 真正的 "手" 和 "眼"。
  - **GUI Server (Python)**: 负责物理机的鼠标移动、点击、键盘输入、屏幕截图 (PyAutoGUI, MSS)。
  - **Browser Server (Node.js)**: 负责接管和控制浏览器实例 (Playwright/Puppeteer)。

### 🔄 数据流向全景
```text
[用户浏览器] --> (HTTPS 443) --> [Nginx 反向代理] 
       --> (HTTP 18789) --> [Next-Web 前端面板]
       --> (HTTP 18790/v1/chat/completions) --> [PicoClaw Gateway]
               |--> (HTTP 11434) --> [本地 Ollama 模型服务 (Qwen2.5)]
               |--> (STDIO 管道通信 / MCP 协议) --> [Python GUI MCP Server] -> [物理键鼠/屏幕]
               |--> (STDIO 管道通信 / MCP 协议) --> [Node Browser MCP Server] -> [Chrome 浏览器]
```

---

## 🛠️ 历史排坑与修复记录

### 1. 初始问题：端口 18789 无法访问
**现象**：最初直接访问 `https://oc.rry.net` 失败，表现为 502/404 或无响应。
**排查过程**：
1. 抓取了 `picoclaw.service` 的日志，发现核心报错：
   `Error: error creating provider: model "" not found in model_list: model "" not found in model_list or providers`
**根本原因**：
PicoClaw v0.2.3 启动时强制要求全局配置文件（`~/.picoclaw/config.json`）中包含默认的模型声明。由于初始配置为空，导致服务启动瞬间崩溃。

### 2. 后端配置修复策略
为了让 PicoClaw 作为合格的 API 网关运行，进行了以下修改：

1. **修改业务配置 `config.yaml`（项目内）**：
   补充了完整的 `models` 声明，确保大模型路由有据可查：
   ```yaml
   providers:
     - name: "ollama"
       type: "ollama"
       base_url: "http://localhost:11434"
       models:
         - name: "qwen2.5:14b"
         - name: "qwen2.5-vl"
   ```

2. **修改全局配置 `~/.picoclaw/config.json`（服务器内）**：
   使用脚本强制修正了核心参数：
   - `gateway.host`: `"0.0.0.0"`
   - `gateway.port`: `18790` (将后端 API 端口改回默认，彻底与前端分离)
   - `agents.defaults.model_name`: `"llama3"` (环境中的默认模型)
   - `agents.defaults.provider`: `"ollama"`

3. **修复 Systemd 服务文件 `picoclaw.service`**：
   启动命令从旧版的 `--config config.yaml` 修正为纯网关模式：
   ```ini
   ExecStart=/home/user/picoclaw-rpa-agent/picoclaw gateway
   ```

### 3. 应对架构变化：补齐前端面板
**发现新问题**：PicoClaw v0.2.3 彻底剥离了内置 Web UI，导致访问端口只返回 404。
**解决方案**：在没有 Docker 的环境下，使用源码编译部署 `ChatGPT-Next-Web`：
1. **安装 Node 环境**：配置 npm 全局路径，安装 `yarn` 和 `pm2`。
2. **拉取与编译**：克隆官方仓库，执行 `yarn install` 和 `yarn build`。
3. **后台启动**：
   ```bash
   PORT=18789 pm2 start yarn --name 'nextweb' -- start
   ```

---

## 🚀 迁移与接手指南

当您在另一台电脑上拉取本项目准备继续开发时，请遵循以下思路：

1. **关注 MCP 层的开发**：因为前端和网关路由已经完全配置妥当且解耦，您后续 **90% 的开发精力应该集中在 `src/mcp_servers/` 目录下**。增加新的 RPA 能力，就是增加新的 MCP Tool。
2. **面板配置检查**：如果前端面板重置或在新的浏览器打开，请务必检查左下角**设置**：
   - **提供商 (Provider)**: `OpenAI` 或 `自定义`
   - **接口地址 (Endpoint)**: `http://192.168.88.152:18790/v1`
   - **API Key**: 随意填写（如 `ollama`）
   - **自定义模型**: 必须填入 `qwen2.5:14b,qwen2.5-vl` 以匹配后端的路由。