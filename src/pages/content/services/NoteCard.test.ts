import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { NoteCard } from './NoteCard';

// Mutable storage for test control
let mockShowThinkContent = false;
let chromeGetSpy: ReturnType<typeof vi.spyOn> | undefined;

// Mock onChanged for storage listener
const mockOnChanged = {
  addListener: vi.fn(),
  removeListener: vi.fn(),
};

// Type for chrome.storage
interface ChromeStorage {
  local: {
    get: ReturnType<typeof vi.fn>;
    set?: ReturnType<typeof vi.fn>;
    remove?: ReturnType<typeof vi.fn>;
  };
  onChanged?: typeof mockOnChanged;
}

// Helper to safely access chrome.storage
function getChromeStorage(): { chrome?: { storage?: ChromeStorage } } {
  return globalThis as unknown as { chrome?: { storage?: ChromeStorage } };
}

describe('NoteCard', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML = '<div id="test-target"></div>';

    // Spy on the existing chrome.storage.local.get from setup.ts
    const chromeStorageLocal = getChromeStorage().chrome?.storage?.local;
    if (chromeStorageLocal?.get) {
      chromeGetSpy = vi
        .spyOn(chromeStorageLocal, 'get')
        .mockImplementation(
          (_keys: string[], callback: (result: { showThinkContent?: boolean }) => void) => {
            callback({ showThinkContent: mockShowThinkContent });
          }
        );
    }

    // Mock chrome.storage.onChanged
    const chrome = getChromeStorage().chrome;
    if (chrome?.storage) {
      chrome.storage.onChanged = mockOnChanged;
    }
  });

  afterEach(() => {
    vi.useRealTimers();
    chromeGetSpy?.mockRestore();
    chromeGetSpy = undefined;
    mockShowThinkContent = false; // Reset for next test
    mockOnChanged.addListener.mockClear();
    mockOnChanged.removeListener.mockClear();
  });

  it('should create a NoteCard instance', () => {
    const target = document.querySelector('#test-target') as HTMLElement;
    const card = new NoteCard({
      id: 'test-note-1',
      originalText: 'Test text',
      targetElement: target,
    });
    expect(card).toBeDefined();
  });

  it('should create shadow root on mount', () => {
    const target = document.querySelector('#test-target') as HTMLElement;
    const card = new NoteCard({
      id: 'test-note-1',
      originalText: 'Test text',
      targetElement: target,
    });

    card.mount();

    const host = target.nextElementSibling as HTMLElement;
    expect(host).not.toBeNull();
    expect(host.className).toBe('__inlinenote_card_host');
    expect(host.shadowRoot).not.toBeNull();
    expect(host.shadowRoot?.mode).toBe('open');
  });

  it('should insert card after target element', () => {
    const target = document.querySelector('#test-target') as HTMLElement;
    const card = new NoteCard({
      id: 'test-note-1',
      originalText: 'Test text',
      targetElement: target,
    });

    card.mount();

    const host = target.nextElementSibling as HTMLElement;
    expect(host?.nextElementSibling).toBeNull();
    expect(target.nextElementSibling).toBe(host);
  });

  it('should remove host element on unmount', () => {
    const target = document.querySelector('#test-target') as HTMLElement;
    const card = new NoteCard({
      id: 'test-note-1',
      originalText: 'Test text',
      targetElement: target,
    });

    card.mount();
    card.unmount();

    expect(target.nextElementSibling?.className).not.toBe('__inlinenote_card_host');
    expect(document.querySelector('.__inlinenote_card_host')).toBeNull();
  });

  it('should update ai-response content', () => {
    const target = document.querySelector('#test-target') as HTMLElement;
    const card = new NoteCard({
      id: 'test-note-1',
      originalText: 'Test text',
      targetElement: target,
    });

    card.mount();
    card.updateAIResponse('AI response content');

    const aiResponse = card.getShadowRoot()?.querySelector('.ai-response');
    // marked adds trailing newline
    expect(aiResponse?.textContent?.trim()).toBe('AI response content');
  });

  it('should render markdown on finalize after streaming', () => {
    const target = document.querySelector('#test-target') as HTMLElement;
    const card = new NoteCard({
      id: 'test-note-1',
      originalText: 'Test text',
      targetElement: target,
    });

    card.mount();
    // Streaming: text is accumulated
    card.appendAIResponse('**bold**');
    card.finalizeAIResponse();

    const aiResponse = card.getShadowRoot()?.querySelector('.ai-response');
    // After finalize, markdown should be rendered to HTML
    expect(aiResponse?.innerHTML).toContain('<strong>bold</strong>');
    expect(aiResponse?.classList.contains('completed')).toBe(true);
    expect(aiResponse?.classList.contains('loading')).toBe(false);
  });

  it('should render markdown on finalize', () => {
    const target = document.querySelector('#test-target') as HTMLElement;
    const card = new NoteCard({
      id: 'test-note-1',
      originalText: 'Test text',
      targetElement: target,
    });

    card.mount();
    card.appendAIResponse('**bold**');
    card.finalizeAIResponse();

    const aiResponse = card.getShadowRoot()?.querySelector('.ai-response');
    // After finalize, markdown should be rendered to HTML
    expect(aiResponse?.innerHTML).toContain('<strong>bold</strong>');
    expect(aiResponse?.classList.contains('completed')).toBe(true);
  });

  it('should show error message with error class', () => {
    const target = document.querySelector('#test-target') as HTMLElement;
    const card = new NoteCard({
      id: 'test-note-1',
      originalText: 'Test text',
      targetElement: target,
    });

    card.mount();
    card.showError('Something went wrong');

    const aiResponse = card.getShadowRoot()?.querySelector('.ai-response');
    expect(aiResponse?.textContent).toBe('错误: Something went wrong');
    expect(aiResponse?.classList.contains('error')).toBe(true);
  });

  it('should handle multiple cards on same page', () => {
    const target1 = document.querySelector('#test-target') as HTMLElement;
    const target2 = document.createElement('div');
    target2.textContent = 'Second target';
    document.body.appendChild(target2);

    const card1 = new NoteCard({
      id: 'test-card-1',
      originalText: 'First text',
      targetElement: target1,
    });

    const card2 = new NoteCard({
      id: 'test-card-2',
      originalText: 'Second text',
      targetElement: target2 as HTMLElement,
    });

    card1.mount();
    card2.mount();

    const hosts = document.querySelectorAll('.__inlinenote_card_host');
    expect(hosts.length).toBe(2);

    card1.unmount();
    expect(document.querySelectorAll('.__inlinenote_card_host').length).toBe(1);

    card2.unmount();
    expect(document.querySelector('.__inlinenote_card_host')).toBeNull();
  });

  it('should have toggle button with collapse icon', () => {
    const target = document.querySelector('#test-target') as HTMLElement;
    const card = new NoteCard({
      id: 'test-note-1',
      originalText: 'Test text',
      targetElement: target,
    });
    card.mount();

    const toggleBtn = card.getShadowRoot()?.querySelector('.toggle-btn');
    expect(toggleBtn?.textContent).toBe('▾');
  });

  it('should start with isCollapsed() returning false', () => {
    const target = document.querySelector('#test-target') as HTMLElement;
    const card = new NoteCard({
      id: 'test-note-1',
      originalText: 'Test text',
      targetElement: target,
    });
    card.mount();

    expect(card.isCollapsed()).toBe(false);
  });

  it('should toggle collapse state when toggleCollapse() is called', () => {
    const target = document.querySelector('#test-target') as HTMLElement;
    const card = new NoteCard({
      id: 'test-note-1',
      originalText: 'Test text',
      targetElement: target,
    });
    card.mount();

    card.toggleCollapse();
    expect(card.isCollapsed()).toBe(true);

    card.toggleCollapse();
    expect(card.isCollapsed()).toBe(false);
  });

  it('should hide card body when collapsed', () => {
    const target = document.querySelector('#test-target') as HTMLElement;
    const card = new NoteCard({
      id: 'test-note-1',
      originalText: 'Test text',
      targetElement: target,
    });
    card.mount();

    card.toggleCollapse();

    const noteCard = card.getShadowRoot()?.querySelector('.note-card') as HTMLElement;
    // Verify collapsed class is on note-card (CSS selector targets it)
    expect(noteCard.classList.contains('collapsed')).toBe(true);
  });

  it('should add .collapsed class to note-card when collapsed', () => {
    const target = document.querySelector('#test-target') as HTMLElement;
    const card = new NoteCard({
      id: 'test-note-1',
      originalText: 'Test text',
      targetElement: target,
    });
    card.mount();

    const noteCard = card.getShadowRoot()?.querySelector('.note-card') as HTMLElement;
    expect(noteCard.classList.contains('collapsed')).toBe(false);

    card.toggleCollapse();
    expect(noteCard.classList.contains('collapsed')).toBe(true);

    card.toggleCollapse();
    expect(noteCard.classList.contains('collapsed')).toBe(false);
  });

  it('should not affect other cards when one is collapsed', () => {
    const target1 = document.querySelector('#test-target') as HTMLElement;
    const target2 = document.createElement('div');
    target2.id = 'test-target-2';
    document.body.appendChild(target2);

    const card1 = new NoteCard({
      id: 'test-card-1',
      originalText: 'First',
      targetElement: target1,
    });
    const card2 = new NoteCard({
      id: 'test-card-2',
      originalText: 'Second',
      targetElement: target2 as HTMLElement,
    });

    card1.mount();
    card2.mount();

    card1.toggleCollapse();

    expect(card1.isCollapsed()).toBe(true);
    expect(card2.isCollapsed()).toBe(false); // Should remain unaffected

    // Cleanup
    card1.unmount();
    card2.unmount();
    target2.remove();
  });

  it('should toggle icon between ▾ and ▴', () => {
    const target = document.querySelector('#test-target') as HTMLElement;
    const card = new NoteCard({
      id: 'test-note-1',
      originalText: 'Test text',
      targetElement: target,
    });
    card.mount();

    const toggleBtn = card.getShadowRoot()?.querySelector('.toggle-btn') as HTMLElement;

    // Initially ▾
    expect(toggleBtn.textContent).toBe('▾');

    // After collapse
    card.toggleCollapse();
    expect(toggleBtn.textContent).toBe('▴');

    // After expand
    card.toggleCollapse();
    expect(toggleBtn.textContent).toBe('▾');
  });

  describe('Filtering', () => {
    beforeEach(() => {
      mockShowThinkContent = false;
    });

    it('should show thinking process when showThinkContent is true', async () => {
      mockShowThinkContent = true;
      const target = document.querySelector('#test-target') as HTMLElement;
      const card = new NoteCard({
        id: 'test-note-1',
        originalText: 'Test text',
        targetElement: target,
      });

      card.mount();
      card.appendAIResponse('Hello <think>reasoning</think> world');

      vi.runAllTimers();
      const aiResponse = card.getShadowRoot()?.querySelector('.ai-response');
      card.finalizeAIResponse();

      const text = aiResponse?.textContent?.replace(/\s+/g, ' ').trim();
      expect(text).toContain('reasoning');
      expect(text).toBe('Hello reasoning world');
    });

    it('should NOT leak partial <think> tags during streaming', async () => {
      const target = document.querySelector('#test-target') as HTMLElement;
      const card = new NoteCard({
        id: 'test-note-1',
        originalText: 'Test text',
        targetElement: target,
      });

      card.mount();
      card.appendAIResponse('He');
      card.appendAIResponse('ll');
      card.appendAIResponse('o <th');

      vi.runAllTimers();
      const aiResponse = card.getShadowRoot()?.querySelector('.ai-response');
      card.finalizeAIResponse();

      const text = aiResponse?.textContent?.trim();
      expect(text).not.toContain('<th');
      expect(text).toBe('Hello');
    });

    it('should correctly handle completed <think> tag during streaming', () => {
      const target = document.querySelector('#test-target') as HTMLElement;
      const card = new NoteCard({
        id: 'test-note-1',
        originalText: 'Test text',
        targetElement: target,
      });

      card.mount();
      card.appendAIResponse('Hello <think>thinking</think> world');
      card.finalizeAIResponse();

      const aiResponse = card.getShadowRoot()?.querySelector('.ai-response');
      const text = aiResponse?.textContent?.replace(/\s+/g, ' ').trim();
      expect(text).not.toContain('<think');
      expect(text).toBe('Hello world');
    });

    it('should strip escaped &lt;think&gt; tags', () => {
      const target = document.querySelector('#test-target') as HTMLElement;
      const card = new NoteCard({
        id: 'test-note-1',
        originalText: 'Test text',
        targetElement: target,
      });

      card.mount();
      card.appendAIResponse('Hello <think>secret</think> world');
      card.finalizeAIResponse();

      const aiResponse = card.getShadowRoot()?.querySelector('.ai-response');
      const html = aiResponse?.innerHTML || '';
      expect(html).not.toContain('&lt;think&gt;');
      expect(html).not.toContain('secret');
    });
  });
});
