import { expect, afterEach, beforeEach, vi } from 'vitest';
import '@testing-library/jest-dom';

// Mock Service Worker
beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.clearAllMocks();
});

// Mock Navigator API
global.navigator = {
  ...global.navigator,
  serviceWorker: {
    register: vi.fn().mockResolvedValue({
      active: true,
      showNotification: vi.fn(),
    }),
    ready: Promise.resolve({
      showNotification: vi.fn(),
    }),
  },
};

// Mock Notification API
global.Notification = class {
  static permission = 'default';
  static requestPermission = vi.fn().mockResolvedValue('granted');
  constructor(title, options) {
    this.title = title;
    this.options = options;
  }
};

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};
global.localStorage = localStorageMock;
