import { portManager } from './portManager';
import { llmService } from './llmService';
import type { ProcessTextMessage, BackgroundMessage } from './messageTypes';

// 注册连接监听
chrome.runtime.onConnect.addListener((port) => {
  console.log('[Background] Port connected:', port.name || port.sender?.tab?.id);
  portManager.handleConnect(port);
});

// 处理来自 Content Script 的消息
chrome.runtime.onMessage.addListener((message: BackgroundMessage, sender, sendResponse) => {
  console.log('[Background] Message received:', message.type);

  // 处理 PROCESS_TEXT 请求
  if (message.type === 'PROCESS_TEXT') {
    const processMsg = message as ProcessTextMessage;
    const tabId = sender.tab?.id;

    if (!tabId) {
      sendResponse({ error: 'No tabId found' });
      return;
    }

    // 调用 LLM Service
    llmService.request({
      text: processMsg.payload.text,
      url: processMsg.payload.url,
      prompt: processMsg.payload.prompt,
      onChunk: (chunk) => {
        portManager.sendToContent(tabId, {
          type: 'STREAM_CHUNK',
          direction: 'to-content',
          payload: { chunk },
        });
      },
      onEnd: (fullResponse) => {
        portManager.sendToContent(tabId, {
          type: 'STREAM_END',
          direction: 'to-content',
          payload: { fullResponse },
        });
      },
      onError: (error) => {
        portManager.sendToContent(tabId, {
          type: 'ERROR',
          direction: 'to-content',
          payload: error,
        });
      },
    });

    sendResponse({ status: 'processing' });
  }

  return true; // 保持消息通道开启
});

console.log('[Background] Service Worker initialized');
