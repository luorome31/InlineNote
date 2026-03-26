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
});
