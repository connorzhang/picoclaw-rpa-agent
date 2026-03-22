#!/bin/bash

# ==========================================
# PicoClaw 部署脚本 (针对 192.168.88.152)
# ==========================================

echo "1. 正在停止旧的 OpenClaw 服务 (释放 18789 端口)..."
# 使用 user-level systemd 停止旧服�?systemctl --user stop openclaw-gateway || true
systemctl --user disable openclaw-gateway || true
# 保底清理端口
fuser -k 18789/tcp || true

echo "2. 创建部署目录..."
mkdir -p ~/picoclaw-rpa-agent
cd ~/picoclaw-rpa-agent

echo "3. 下载官方 PicoClaw 二进制文�?.."
# 根据架构下载，这里假设您的服务器�?x86_64
wget -qO picoclaw_Linux_x86_64.tar.gz https://github.com/sipeed/picoclaw/releases/latest/download/picoclaw_Linux_x86_64.tar.gz
tar -xzf picoclaw_Linux_x86_64.tar.gz
chmod +x picoclaw

echo "4. 安装 MCP Server 的依�?.."
# GUI 依赖
pip3 install mcp pyautogui pillow opencv-python --user
# Browser 依赖
npm install @modelcontextprotocol/sdk playwright
npx playwright install chromium

echo "5. 配置 User-Level Systemd 服务..."
mkdir -p ~/.config/systemd/user/
cp picoclaw.service ~/.config/systemd/user/

systemctl --user daemon-reload
systemctl --user enable picoclaw
systemctl --user start picoclaw

echo "=========================================="
echo "部署完成！PicoClaw 已经在后台运行�?
echo "您现在可以通过 https://oc.rry.net 访问了�?
echo "查看日志请运�? journalctl --user -u picoclaw -f"
echo "=========================================="