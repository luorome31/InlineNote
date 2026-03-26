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
});
