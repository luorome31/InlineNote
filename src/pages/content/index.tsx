import React from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';
import { useState } from 'react';
import { ElementSelector } from './services/ElementSelector';
import { HighlightController } from './services/HighlightController';
import { NoteCard } from './services/NoteCard';
import type { SelectedBlock } from './types/content.types';
import { KeyboardController } from './services/KeyboardController';
import { ExportPreviewModal } from './components/ExportPreviewModal';
import type { NoteData } from '../background/messageTypes';
import { apiConfig } from '@pages/background/config';

let noteCard: NoteCard | null = null;
let keyboardController: KeyboardController | null = null;
let exportModal: ExportPreviewModal | null = null;
let currentPageNotes: NoteData[] = [];
let siteDisabled: boolean = false;
// Track the noteId of the currently processing note to prevent duplicates
let processingNoteId: string | null = null;

// Module-level refs for keyboard handler access
let highlightRef: React.RefObject<HighlightController | null> =
  React.createRef<HighlightController | null>();
let selectedBlockRef: React.RefObject<SelectedBlock | null> =
  React.createRef<SelectedBlock | null>();
let setSelectedBlockExternal: ((value: SelectedBlock | null) => void) | null = null;

async function loadPageNotes(): Promise<NoteData[]> {
  return new Promise((resolve) => {
    chrome.storage.local.get(['pageNotes'], (result) => {
      const allNotes = (result.pageNotes || {}) as Record<string, { notes: NoteData[] }>;
      const pageUrl = window.location.href;
      const pageData = allNotes[pageUrl];
      resolve(pageData?.notes || []);
    });
  });
}

function generateMarkdown(notes: NoteData[], pageTitle: string, pageUrl: string): string {
  const header = `# ${pageTitle}\n\nURL: ${pageUrl}\n\n---\n\n`;
  const noteContent = notes
    .map((note) => {
      const date = new Date(note.createdAt).toLocaleString('zh-CN');
      return `## 笔记 (${date})\n\n> ${note.originalText}\n\n${note.aiResponse}\n\n---\n`;
    })
    .join('\n');
  return header + noteContent;
}

function downloadMarkdown(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function handleEscape(): boolean {
  // 关闭导出模态框
  if (exportModal) {
    exportModal.unmount();
    exportModal = null;
    // 清除高亮
    highlightRef.current?.clearHighlight();
    // 清除选中状态
    selectedBlockRef.current = null;
    setSelectedBlockExternal?.(null);
    return true;
  }
  // 关闭卡片
  if (noteCard) {
    noteCard.unmount();
    noteCard = null;
    // 清除高亮
    highlightRef.current?.clearHighlight();
    // 清除选中状态
    selectedBlockRef.current = null;
    setSelectedBlockExternal?.(null);
    return true;
  }
  return false;
}

async function handleExportShortcut(): Promise<boolean> {
  // 如果已打开模态框，先关闭
  if (exportModal) {
    exportModal.unmount();
    exportModal = null;
    return true;
  }

  // 读取当前页笔记
  currentPageNotes = await loadPageNotes();

  // 创建导出预览模态框
  exportModal = new ExportPreviewModal({
    notes: currentPageNotes,
    pageUrl: window.location.href,
    pageTitle: document.title || '无标题页面',
    onConfirm: () => {
      const markdown = generateMarkdown(
        currentPageNotes,
        document.title || 'InlineNote 导出',
        window.location.href
      );
      const filename = `inlinenote-${Date.now()}.md`;
      downloadMarkdown(markdown, filename);
      exportModal?.unmount();
      exportModal = null;
    },
    onCancel: () => {
      exportModal?.unmount();
      exportModal = null;
    },
  });
  exportModal.mount();
  return true;
}

function createNoteCard(
  targetElement: HTMLElement,
  originalText: string,
  pageUrl: string,
  rect?: { width: number }
) {
  // Prevent duplicate note cards for the same text being processed
  if (processingNoteId) {
    console.log('[ContentScript] Already processing a note, skipping duplicate creation');
    return;
  }

  // Generate unique id for this note at creation time
  const noteId = `note-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  processingNoteId = noteId;

  const noteCardInstance = new NoteCard({
    id: noteId,
    originalText,
    targetElement,
    rect,
    onClose: (closedNoteId: string) => {
      // Remove note from currentPageNotes by id
      currentPageNotes = currentPageNotes.filter((n) => n.id !== closedNoteId);
      console.log('[ContentScript] Note closed, remaining notes:', currentPageNotes.length);
      // Notify popup about note count change
      chrome.runtime
        .sendMessage({ type: 'NOTES_UPDATED', notes: currentPageNotes })
        .catch(() => {});
      // Only null if this specific instance is still the current noteCard
      // (not if a newer card has replaced it)
      if (noteCard === noteCardInstance) {
        noteCard = null;
      }
      // Clear processing flag when note is closed
      if (processingNoteId === closedNoteId) {
        processingNoteId = null;
      }
    },
  });
  noteCard = noteCardInstance;
  noteCardInstance.mount();

  // Send PROCESS_TEXT message to Background to trigger LLM request
  console.log('[ContentScript] Sending PROCESS_TEXT request for:', originalText.slice(0, 50));
  chrome.runtime
    .sendMessage({
      type: 'PROCESS_TEXT',
      direction: 'to-background',
      payload: {
        text: originalText,
        url: pageUrl,
      },
    })
    .then(() => {
      console.log('[ContentScript] PROCESS_TEXT request sent successfully');
    })
    .catch((err) => {
      console.error('[ContentScript] Failed to send PROCESS_TEXT:', err);
      noteCard?.showError('发送请求失败: ' + err.message);
    });
}

// Message types from Background (defined locally since content script can't import from background)
interface StreamChunk {
  type: 'STREAM_CHUNK';
  direction: 'to-content';
  payload: { chunk: string };
}
interface StreamEnd {
  type: 'STREAM_END';
  direction: 'to-content';
  payload: { fullResponse: string };
}
interface ErrorMsg {
  type: 'ERROR';
  direction: 'to-content';
  payload: { code: string; message: string };
}
interface SiteDisabledMsg {
  type: 'SITE_DISABLED';
  direction: 'to-content';
  disabled: boolean;
}
type ContentMessage = StreamChunk | StreamEnd | ErrorMsg;

// Listen for messages from Background
chrome.runtime.onMessage.addListener(
  (
    message: ContentMessage | { type: 'GET_NOTES'; direction: 'to-content' } | SiteDisabledMsg,
    sender,
    sendResponse
  ) => {
    console.log('[ContentScript] Message received:', message.type);

    // Handle GET_NOTES from Popup
    if (message.type === 'GET_NOTES' && message.direction === 'to-content') {
      console.log(
        '[ContentScript] GET_NOTES - currentPageNotes:',
        JSON.stringify(currentPageNotes)
      );
      sendResponse({ notes: currentPageNotes });
      return true;
    }

    // Handle SITE_DISABLED from Popup
    if (message.type === 'SITE_DISABLED') {
      siteDisabled = message.disabled;
      console.log('[ContentScript] SITE_DISABLED - siteDisabled:', siteDisabled);
      if (siteDisabled) {
        // Remove existing note cards when site is disabled
        noteCard?.unmount();
        noteCard = null;
      }
      return;
    }

    if (message.type === 'STREAM_CHUNK') {
      console.log('[ContentScript] STREAM_CHUNK:', message.payload.chunk.slice(0, 30));
      noteCard?.appendAIResponse(message.payload.chunk);
    } else if (message.type === 'STREAM_END') {
      console.log('[ContentScript] STREAM_END');
      // Capture the completed note BEFORE finalize (which clears _aiBuffer)
      if (noteCard) {
        const noteId = noteCard.getId();
        const originalText = noteCard.getOriginalText();
        const aiResponse = noteCard.getAIResponse();
        console.log(
          '[ContentScript] STREAM_END - originalText:',
          originalText.slice(0, 50),
          'aiResponse:',
          aiResponse.slice(0, 50)
        );
        const noteData: NoteData = {
          id: noteId,
          originalText,
          aiResponse,
          createdAt: Date.now(),
        };
        // Avoid duplicates by checking if note with same id already exists
        const isDuplicate = currentPageNotes.some((n) => n.id === noteId);
        console.log('[ContentScript] Is duplicate?', isDuplicate);
        if (!isDuplicate) {
          currentPageNotes.push(noteData);
          console.log('[ContentScript] Stored note, total notes:', currentPageNotes.length);
        }
      }
      noteCard?.finalizeAIResponse();
      // Clear processing flag
      processingNoteId = null;
    } else if (message.type === 'ERROR') {
      console.error('[ContentScript] ERROR:', message.payload.code, message.payload.message);
      noteCard?.showError(message.payload.message);
      // Clear processing flag on error too
      processingNoteId = null;
    }
  }
);

const div = document.createElement('div');
div.id = '__root';
document.body.appendChild(div);

const rootContainer = document.querySelector('#__root');
if (!rootContainer) throw new Error("Can't find Content root element");
const root = createRoot(rootContainer);

// Demo component to show the selected block info
function SelectionDisplay() {
  const [selectedBlock, setSelectedBlock] = useState<SelectedBlock | null>(null);

  const selectorRef = React.useRef<ElementSelector | null>(null);

  React.useEffect(() => {
    // Check if current site is disabled
    try {
      const hostname = window.location.hostname;
      chrome.storage.local.get(['disabledSites'], (result: { disabledSites?: string[] }) => {
        const sites = result.disabledSites || [];
        siteDisabled = sites.includes(hostname);
        console.log('[ContentScript] Init - checking site disabled:', hostname, siteDisabled);
      });
    } catch {
      // Invalid URL
    }

    // Register setSelectedBlock for keyboard handler access
    setSelectedBlockExternal = setSelectedBlock;

    selectorRef.current = new ElementSelector();
    highlightRef.current = new HighlightController();

    selectorRef.current.start((block) => {
      selectedBlockRef.current = block;
      setSelectedBlock(block);
      if (highlightRef.current) {
        highlightRef.current.updateHighlightPosition(block.rect);
      }
    });

    highlightRef.current.start();

    // 初始化 KeyboardController
    keyboardController = new KeyboardController({
      onEscape: handleEscape,
      onExportShortcut: handleExportShortcut,
    });
    keyboardController.start();

    // Create NoteCard on Alt+Click
    const handleMouseDown = (e: MouseEvent) => {
      if (e.altKey && selectedBlockRef.current && !siteDisabled) {
        createNoteCard(
          selectedBlockRef.current.element,
          selectedBlockRef.current.text,
          window.location.href,
          { width: selectedBlockRef.current.rect.width }
        );
      }
    };

    document.addEventListener('mousedown', handleMouseDown);

    return () => {
      selectorRef.current?.stop();
      highlightRef.current?.dispose();
      document.removeEventListener('mousedown', handleMouseDown);
      keyboardController?.dispose();
      keyboardController = null;
    };
  }, []);

  if (!apiConfig.debug) {
    return null;
  }

  if (!selectedBlock) {
    return (
      <div className="fixed bottom-4 left-4 bg-amber-400 text-black px-4 py-2 rounded-lg z-50">
        Move mouse over content, hold Alt for highlight...
      </div>
    );
  }

  return (
    <div className="fixed bottom-4 left-4 bg-amber-400 text-black px-4 py-2 rounded-lg z-50 max-w-lg">
      <div className="font-bold mb-1">Selected Block:</div>
      <div className="text-sm truncate">&quot;{selectedBlock.text.slice(0, 50)}...&quot;</div>
      <div className="text-xs mt-1 opacity-70">
        Rect: {selectedBlock.rect.width.toFixed(0)}x{selectedBlock.rect.height.toFixed(0)}
      </div>
      <div className="text-xs mt-1 opacity-70">Alt+Click to create note</div>
    </div>
  );
}

root.render(<SelectionDisplay />);

console.log('content script loaded');
