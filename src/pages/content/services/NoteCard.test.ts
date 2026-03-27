import { describe, it, expect, beforeEach } from 'vitest';
import { NoteCard } from './NoteCard';

describe('NoteCard', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="test-target"></div>';
  });

  it('should create a NoteCard instance', () => {
    const target = document.querySelector('#test-target') as HTMLElement;
    const card = new NoteCard({
      originalText: 'Test text',
      targetElement: target,
    });
    expect(card).toBeDefined();
  });

  it('should create shadow root on mount', () => {
    const target = document.querySelector('#test-target') as HTMLElement;
    const card = new NoteCard({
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
      originalText: 'Test text',
      targetElement: target,
    });

    card.mount();
    card.updateAIResponse('<p>AI 的回复内容</p>');

    const aiResponse = card.getShadowRoot()?.querySelector('.ai-response');
    expect(aiResponse?.innerHTML).toBe('<p>AI 的回复内容</p>');
  });

  it('should append AI response text', () => {
    const target = document.querySelector('#test-target') as HTMLElement;
    const card = new NoteCard({
      originalText: 'Test text',
      targetElement: target,
    });

    card.mount();
    // First chunk replaces placeholder, subsequent chunks append
    card.appendAIResponse('Hello ');
    card.appendAIResponse('World');

    const aiResponse = card.getShadowRoot()?.querySelector('.ai-response');
    expect(aiResponse?.textContent).toBe('Hello World');
  });

  it('should finalize AI response with completed class', () => {
    const target = document.querySelector('#test-target') as HTMLElement;
    const card = new NoteCard({
      originalText: 'Test text',
      targetElement: target,
    });

    card.mount();
    card.finalizeAIResponse();

    const aiResponse = card.getShadowRoot()?.querySelector('.ai-response');
    expect(aiResponse?.classList.contains('completed')).toBe(true);
  });

  it('should show error message with error class', () => {
    const target = document.querySelector('#test-target') as HTMLElement;
    const card = new NoteCard({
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
      originalText: 'First text',
      targetElement: target1,
    });

    const card2 = new NoteCard({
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
});
