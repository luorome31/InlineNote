export interface NoteCardOptions {
  originalText: string;
  targetElement: HTMLElement;
  onClose?: () => void;
}

export class NoteCard {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  constructor(_options: NoteCardOptions) {}
}
