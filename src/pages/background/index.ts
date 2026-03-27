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
  console.log('[Background] Message received:', message.type, 'from tab:', sender.tab?.id);

  // 处理 PROCESS_TEXT 请求
  if (message.type === 'PROCESS_TEXT') {
    const processMsg = message as ProcessTextMessage;
    const tabId = sender.tab?.id;

    if (!tabId) {
      console.error('[Background] No tabId found in sender');
      sendResponse({ error: 'No tabId found' });
      return;
    }

    console.log('[Background] Processing text:', processMsg.payload.text.slice(0, 50), 'from URL:', processMsg.payload.url);

    // 调用 LLM Service
    llmService.request({
      text: processMsg.payload.text,
      url: processMsg.payload.url,
      prompt: processMsg.payload.prompt,
      onChunk: (chunk) => {
        console.log('[Background] Sending STREAM_CHUNK to tab', tabId, ':', chunk.slice(0, 30));
        chrome.tabs.sendMessage(tabId, {
          type: 'STREAM_CHUNK',
          direction: 'to-content',
          payload: { chunk },
        }).catch((err) => console.error('[Background] Failed to send STREAM_CHUNK:', err));
      },
      onEnd: (fullResponse) => {
        console.log('[Background] Sending STREAM_END to tab', tabId, ', full response length:', fullResponse.length);
        chrome.tabs.sendMessage(tabId, {
          type: 'STREAM_END',
          direction: 'to-content',
          payload: { fullResponse },
        }).catch((err) => console.error('[Background] Failed to send STREAM_END:', err));
      },
      onError: (error) => {
        console.error('[Background] Sending ERROR to tab', tabId, ':', error.code, error.message);
        chrome.tabs.sendMessage(tabId, {
          type: 'ERROR',
          direction: 'to-content',
          payload: error,
        }).catch((err) => console.error('[Background] Failed to send ERROR:', err));
      },
    });

    sendResponse({ status: 'processing' });
  }

  return true; // 保持消息通道开启
});

console.log('[Background] Service Worker initialized');
