import React from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';
import { useState } from 'react';
import { ElementSelector } from './services/ElementSelector';
import { HighlightController } from './services/HighlightController';
import { NoteCard } from './services/NoteCard';
import type { SelectedBlock } from './types/content.types';

let noteCard: NoteCard | null = null;

// Note: Singleton behavior - creating a new NoteCard orphans the previous one.
// For MVP, this is acceptable as the user selects a new block to analyze.
function createNoteCard(targetElement: HTMLElement, originalText: string) {
  noteCard = new NoteCard({
    originalText,
    targetElement,
    onClose: () => {
      noteCard = null;
    },
  });
  noteCard.mount();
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
chrome.runtime.onMessage.addListener((message: ContentMessage, _sender, _sendResponse) => {
  if (message.type === 'STREAM_CHUNK') {
    noteCard?.appendAIResponse(message.payload.chunk);
  } else if (message.type === 'STREAM_END') {
    noteCard?.finalizeAIResponse();
  } else if (message.type === 'ERROR') {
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

  const selectorRef = React.useRef<ElementSelector | null>(null);
  const highlightRef = React.useRef<HighlightController | null>(null);

  React.useEffect(() => {
    selectorRef.current = new ElementSelector();
    highlightRef.current = new HighlightController();

    selectorRef.current.start((block) => {
      setSelectedBlock(block);
      if (highlightRef.current) {
        highlightRef.current.updateHighlightPosition(block.rect);
      }
      // Create NoteCard for the selected block
      createNoteCard(block.element, block.text);
    });

    highlightRef.current.start();

    return () => {
      selectorRef.current?.stop();
      highlightRef.current?.dispose();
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
      <div className="text-xs mt-1 opacity-70">Hold Alt for highlight</div>
    </div>
  );
}

root.render(<SelectionDisplay />);

console.log('content script loaded');
