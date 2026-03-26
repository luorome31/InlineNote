import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import '@testing-library/jest-dom';

// cleanup after each test
// runs after each test case
afterEach(() => {
  cleanup();
});

const portMock = {
  postMessage: vi.fn(),
  onMessage: {
    addListener: vi.fn(),
    removeListener: vi.fn(),
  },
  disconnect: vi.fn(),
};

const chromeMock = {
  runtime: {
    id: 'test-extension-id',
    sendMessage: vi.fn(),
    onMessage: {
      addListener: vi.fn(),
      removeListener: vi.fn(),
    },
    onConnect: {
      addListener: vi.fn(),
      removeListener: vi.fn(),
    },
    connect: vi.fn().mockReturnValue(portMock),
  },
  storage: {
    local: {
      get: vi.fn(),
      set: vi.fn(),
      remove: vi.fn(),
    },
  },
  tabs: {
    sendMessage: vi.fn(),
  },
  downloads: {
    download: vi.fn(),
  },
};

Object.defineProperty(globalThis, 'chrome', {
  value: chromeMock,
  writable: true,
  configurable: true,
});

// Global type augmentation for portMock
declare global {
  var portMock: typeof portMock;
}

globalThis.portMock = portMock;
