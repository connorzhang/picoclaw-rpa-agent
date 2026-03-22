import os
import sys
import base64
import json
import logging
from io import BytesIO
from mcp.server.fastmcp import FastMCP
from PIL import Image

# 延迟导入，防止在无 GUI 环境(如纯 Linux 服务器)启动时直接崩溃
try:
    import pyautogui
except ImportError:
    pyautogui = None

# 初始化 FastMCP 服务器
mcp = FastMCP("GUI_Automation_Node")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("gui_mcp")

@mcp.tool()
def gui_get_screenshot() -> str:
    """
    获取当前电脑屏幕的实时截图，返回 base64 编码的图像数据。
    用于给视觉模型(VLM)提供当前屏幕状态。
    """
    if not pyautogui:
        return "Error: pyautogui is not installed or no display available."
    
    try:
        screenshot = pyautogui.screenshot()
        # 压缩图片以节省 Token 和传输时间
        screenshot.thumbnail((1920, 1080), Image.Resampling.LANCZOS)
        
        buffered = BytesIO()
        screenshot.save(buffered, format="JPEG", quality=80)
        img_str = base64.b64encode(buffered.getvalue()).decode("utf-8")
        return f"data:image/jpeg;base64,{img_str}"
    except Exception as e:
        logger.error(f"Screenshot failed: {e}")
        return f"Error taking screenshot: {str(e)}"

@mcp.tool()
def gui_mouse_click(x: int, y: int, button: str = "left", clicks: int = 1) -> str:
    """
    在指定的物理屏幕 x, y 坐标执行鼠标点击。
    
    Args:
        x: 屏幕 X 坐标
        y: 屏幕 Y 坐标
        button: 鼠标按键 ('left', 'right', 'middle')
        clicks: 点击次数 (1为单击，2为双击)
    """
    if not pyautogui:
        return "Error: pyautogui is not available."
    
    try:
        pyautogui.moveTo(x, y, duration=0.2)
        pyautogui.click(button=button, clicks=clicks)
        return f"Successfully clicked {button} button {clicks} times at ({x}, {y})"
    except Exception as e:
        return f"Error clicking mouse: {str(e)}"

@mcp.tool()
def gui_keyboard_type(text: str, press_enter: bool = False) -> str:
    """
    模拟键盘输入指定的文本。
    
    Args:
        text: 要输入的文本内容
        press_enter: 输入完成后是否按下回车键
    """
    if not pyautogui:
        return "Error: pyautogui is not available."
    
    try:
        pyautogui.write(text, interval=0.05)
        if press_enter:
            pyautogui.press('enter')
        return f"Successfully typed text: '{text}'"
    except Exception as e:
        return f"Error typing text: {str(e)}"

if __name__ == "__main__":
    # 使用 stdio 方式运行 MCP 服务器 (PicoClaw 默认调用方式)
    mcp.run()
