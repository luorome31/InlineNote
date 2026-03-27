/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { portManager } from './portManager';

// Mock port type (partial implementation of chrome.runtime.Port)
type MockPort = {
  postMessage: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
  sender: { tab: { id: number } };
  name: string;
  onMessage: { addListener: ReturnType<typeof vi.fn>; removeListener: ReturnType<typeof vi.fn> };
  onDisconnect: { addListener: ReturnType<typeof vi.fn>; removeListener: ReturnType<typeof vi.fn> };
};

// 模拟 chrome.runtime
const mockPort: MockPort = {
  postMessage: vi.fn(),
  disconnect: vi.fn(),
  sender: { tab: { id: 123 } },
  name: '',
  onMessage: { addListener: vi.fn(), removeListener: vi.fn() },
  onDisconnect: { addListener: vi.fn(), removeListener: vi.fn() },
};

vi.stubGlobal('chrome', {
  runtime: {
    connect: vi.fn().mockReturnValue(mockPort),
    onConnect: { addListener: vi.fn() },
  },
});

describe('PortManager', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset internal state by clearing ports
    portManager._resetForTesting();
  });

  describe('getPort / isConnected', () => {
    it('should return undefined for unknown tabId', () => {
      expect(portManager.getPort(999)).toBeUndefined();
      expect(portManager.isConnected(999)).toBe(false);
    });
  });

  describe('handleConnect', () => {
    it('should register port by tabId from sender.tab', () => {
      const port = { ...mockPort, sender: { tab: { id: 123 } } };
      portManager.handleConnect(port as any);

      expect(portManager.isConnected(123)).toBe(true);
      expect(portManager.getPort(123)).toBe(port);
    });

    it('should register port by tabId from port.name fallback', () => {
      const port = { ...mockPort, sender: {}, name: '456' };
      portManager.handleConnect(port as any);

      expect(portManager.isConnected(456)).toBe(true);
    });

    it('should disconnect existing port before connecting new one', () => {
      const port1 = { ...mockPort, sender: { tab: { id: 789 } }, disconnect: vi.fn() };
      const port2 = { ...mockPort, sender: { tab: { id: 789 } }, disconnect: vi.fn() };

      portManager.handleConnect(port1 as any);
      portManager.handleConnect(port2 as any);

      expect(port1.disconnect).toHaveBeenCalled();
      expect(portManager.getPort(789)).toBe(port2);
    });
  });

  describe('sendToContent', () => {
    it('should post message to correct port', () => {
      const port = { ...mockPort, sender: { tab: { id: 100 } }, postMessage: vi.fn() };
      portManager.handleConnect(port as any);

      const message = {
        type: 'STREAM_CHUNK' as const,
        direction: 'to-content' as const,
        payload: { chunk: 'hello' },
      };
      portManager.sendToContent(100, message);

      expect(port.postMessage).toHaveBeenCalledWith(message);
    });

    it('should warn when no port found for tabId', () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      const message = {
        type: 'STREAM_CHUNK' as const,
        direction: 'to-content' as const,
        payload: { chunk: 'hello' },
      };
      portManager.sendToContent(999, message);

      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('No port found'));
    });
  });

  describe('disconnect', () => {
    it('should disconnect and remove port', () => {
      const port = { ...mockPort, sender: { tab: { id: 200 } }, disconnect: vi.fn() };
      portManager.handleConnect(port as any);

      portManager.disconnect(200);

      expect(port.disconnect).toHaveBeenCalled();
      expect(portManager.isConnected(200)).toBe(false);
    });
  });

  describe('getConnectedTabs', () => {
    it('should return all connected tabIds', () => {
      portManager.handleConnect({ ...mockPort, sender: { tab: { id: 1 } } } as any);
      portManager.handleConnect({ ...mockPort, sender: { tab: { id: 2 } } } as any);

      const tabs = portManager.getConnectedTabs();
      expect(tabs).toContain(1);
      expect(tabs).toContain(2);
      expect(tabs.length).toBe(2);
    });
  });
});
