import type { BackgroundMessage } from './messageTypes';

class PortManager {
  // 按 tabId 存储 Port 连接
  private ports: Map<number, chrome.runtime.Port> = new Map();

  // 获取指定 Tab 的 Port
  getPort(tabId: number): chrome.runtime.Port | undefined {
    return this.ports.get(tabId);
  }

  // 检查是否已连接
  isConnected(tabId: number): boolean {
    return this.ports.has(tabId);
  }

  // 向指定 Tab 的 Content Script 发送消息
  sendToContent(tabId: number, message: BackgroundMessage): void {
    const port = this.ports.get(tabId);
    if (!port) {
      console.warn(`[PortManager] No port found for tab ${tabId}`);
      return;
    }
    port.postMessage(message);
  }

  // 处理新的连接请求
  handleConnect(port: chrome.runtime.Port): void {
    const tabId = this.getTabIdFromPort(port);
    if (tabId === null) {
      console.warn('[PortManager] Cannot determine tabId from port');
      return;
    }

    // 如果已存在连接，先断开
    if (this.ports.has(tabId)) {
      const existingPort = this.ports.get(tabId)!;
      try {
        existingPort.disconnect();
      } catch (e) {
        // ignore
      }
    }

    this.ports.set(tabId, port);

    // 监听断开连接
    port.onDisconnect.addListener(() => {
      this.ports.delete(tabId);
      console.log(`[PortManager] Port disconnected for tab ${tabId}`);
    });

    console.log(`[PortManager] Port connected for tab ${tabId}`);
  }

  // 断开指定 Tab 的连接
  disconnect(tabId: number): void {
    const port = this.ports.get(tabId);
    if (port) {
      try {
        port.disconnect();
      } catch (e) {
        // ignore
      }
      this.ports.delete(tabId);
    }
  }

  // 从 Port 对象中提取 tabId
  private getTabIdFromPort(port: chrome.runtime.Port): number | null {
    if (port.sender?.tab?.id) {
      return port.sender.tab.id;
    }
    if (port.name && !isNaN(Number(port.name))) {
      return Number(port.name);
    }
    return null;
  }

  // 获取所有已连接的 tabId
  getConnectedTabs(): number[] {
    return Array.from(this.ports.keys());
  }

  // 仅供测试使用：重置内部状态
  _resetForTesting(): void {
    this.ports.clear();
  }
}

// 单例导出
export const portManager = new PortManager();
