# PicoClaw-RPA 智能体编排架构设计文档 (基于官方 Go 版本)

## 1. 架构愿景与核心理念
本项目旨在从传统的“单模型响应式视觉 RPA”全面升级为**“多智能体编排（Multi-Agent Orchestration）”**架构。
我们将直接采用 **官方开源的 PicoClaw (基于 Go 语言)** 作为系统的主控大脑，结合其原生支持的**长期记忆库（JSONL/SQLite）**、**原生 MCP (Model Context Protocol) 集成**以及强大的模型路由能力，实现任务的自主规划、按需调用视觉模型。

核心设计哲学：
1. **轻重分离 (Compute Routing)**：利用 PicoClaw 极轻量 (<10MB) 的特性，将其部署为常驻进程。它原生支持基于规则的模型路由，简单对话和流程规划走轻量级文本大模型（如 Qwen2.5/DeepSeek-V3），速度极快；只有在需要看屏幕时，才调用沉重的多模态大模型（如 Qwen-VL）。
2. **底层标准化 (原生 MCP 集成)**：PicoClaw 已经在 v0.2.1 版本中官方支持了 MCP 协议。我们只需要编写独立的 MCP Server（Python 写视觉和键鼠控制，Node.js 写浏览器控制），并在 PicoClaw 的配置文件中挂载即可。
3. **双模执行引擎 (Dual-Mode Execution)**：通过 MCP 挂载，同时支持“物理键鼠流 (GUI Automation)”和“DOM节点流 (Browser Automation)”。

---

## 2. 系统核心模块设计

整个系统将分为四个主要层级（Layer）：

### 2.1 主控大脑层 (Orchestrator Layer) - 基于官方 PicoClaw (Go)
这是整个系统的指挥中心。
- **形态**：下载官方预编译的单文件可执行程序 (picoclaw.exe / picoclaw)。
- **核心职责**：
  1. **意图解析与记忆**：利用 PicoClaw 内置的记忆系统存储上下文。
  2. **模型路由**：通过 PicoClaw 配置文件，将文本任务和视觉任务分别路由到 Ollama 的不同模型。
  3. **MCP 调度**：原生接管底层的 MCP Server。

### 2.2 视觉引擎层 (Vision Engine Layer) - 基于 Qwen-VL / VLM
PicoClaw v0.2.1 已经原生支持了“视觉管线”。我们可以直接向 Agent 发送图片，PicoClaw 会自动 base64 编码并对接多模态 LLM。或者，我们也可以将其封装为独立的 Vision MCP Server。

### 2.3 双模执行节点层 (Dual-Mode MCP Servers)
我们需要自己编写并提供给 PicoClaw 的能力插件。

#### 模式 A: 物理键鼠模式 (GUI MCP Server)
- **技术栈**：Python, PyAutoGUI, OpenCV。
- **能力**：提供 `gui_get_screenshot`, `gui_mouse_click` 等工具。

#### 模式 B: 浏览器 DOM 模式 (Browser MCP Server)
- **技术栈**：Node.js, Playwright / Puppeteer。
- **能力**：提供 `browser_navigate`, `browser_click_element` 等工具，实现无图极速点击。

---

## 3. 实施路径 (基于官方 PicoClaw)

既然我们决定直接使用官方 PicoClaw 框架，我们的工程重心将从“写大脑”转变为“配置大脑”+“写手脚”。

1. **Phase 1: 安装与配置 PicoClaw**
   - 从 GitHub Releases 下载预编译好的 `picoclaw` 二进制文件。
   - 编写 PicoClaw 的配置文件 (`config.yaml`)，配置 Ollama 节点 (`http://192.168.88.152:11434`)。
2. **Phase 2: 编写 GUI MCP Server (Python)**
   - 编写一个标准的 Python 脚本，暴露键鼠操作工具。
3. **Phase 3: 编写 Browser MCP Server (Node.js)**
   - 编写一个标准的 Node 脚本，暴露网页操作工具。
4. **Phase 4: 在 PicoClaw 中挂载 MCP**
   - 在 PicoClaw 的配置中注册这两个本地 MCP Server，启动联调。
