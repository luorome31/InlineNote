import React from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';
import { useState, useRef } from 'react';
import { ElementSelector } from './services/ElementSelector';
import { HighlightController } from './services/HighlightController';
import { NoteCard } from './services/NoteCard';
import type { SelectedBlock } from './types/content.types';

let noteCard: NoteCard | null = null;

function createNoteCard(targetElement: HTMLElement, originalText: string, pageUrl: string) {
  const noteCardInstance = new NoteCard({
    originalText,
    targetElement,
    onClose: () => {
      // Only null if this specific instance is still the current noteCard
      // (not if a newer card has replaced it)
      if (noteCard === noteCardInstance) {
        noteCard = null;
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
type ContentMessage = StreamChunk | StreamEnd | ErrorMsg;

// Listen for messages from Background
chrome.runtime.onMessage.addListener((message: ContentMessage) => {
  console.log('[ContentScript] Message received from Background:', message.type);
  if (message.type === 'STREAM_CHUNK') {
    console.log('[ContentScript] STREAM_CHUNK:', message.payload.chunk.slice(0, 30));
    noteCard?.appendAIResponse(message.payload.chunk);
  } else if (message.type === 'STREAM_END') {
    console.log('[ContentScript] STREAM_END');
    noteCard?.finalizeAIResponse();
  } else if (message.type === 'ERROR') {
    console.error('[ContentScript] ERROR:', message.payload.code, message.payload.message);
    noteCard?.showError(message.payload.message);
  }
});

const div = document.createElement('div');
div.id = '__root';
document.body.appendChild(div);

const rootContainer = document.querySelector('#__root');
if (!rootContainer) throw new Error("Can't find Content root element");
const root = createRoot(rootContainer);

// Demo component to show the selected block info
function SelectionDisplay() {
  const [selectedBlock, setSelectedBlock] = useState<SelectedBlock | null>(null);
  const selectedBlockRef = useRef<SelectedBlock | null>(null);

  const selectorRef = React.useRef<ElementSelector | null>(null);
  const highlightRef = React.useRef<HighlightController | null>(null);

  React.useEffect(() => {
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

    // Create NoteCard on Alt+Click (Alt+N shortcut will be implemented in T014)
    const handleMouseDown = (e: MouseEvent) => {
      if (e.altKey && selectedBlockRef.current) {
        createNoteCard(
          selectedBlockRef.current.element,
          selectedBlockRef.current.text,
          window.location.href
        );
      }
    };

    document.addEventListener('mousedown', handleMouseDown);

    return () => {
      selectorRef.current?.stop();
      highlightRef.current?.dispose();
      document.removeEventListener('mousedown', handleMouseDown);
    };
  }, []);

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
