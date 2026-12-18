import { afterEach, beforeEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import { mockScreenPosition } from '@/testing/mocks/screenPosition';
import { mockVoice } from '@/testing/mocks/voice';
import '@testing-library/jest-dom/vitest';

// Stub browser APIs not available in jsdom
if (typeof window !== 'undefined') {
  window.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  HTMLElement.prototype.scrollIntoView = vi.fn();
  HTMLElement.prototype.scrollTo = vi.fn();
}

// Audio is said by a voice in memory, and a test that listens mocks its own
beforeEach(() => {
  mockVoice();
});

// Everything is on the screen, and a test that scrolls mocks its own
beforeEach(() => {
  mockScreenPosition({ isNear: true });
});

// Tests answer their own requests, so that a mistake can never reach the live site
const realFetch = globalThis.fetch;
globalThis.fetch = (input, init) => {
  const url = input instanceof Request ? input.url : String(input);
  const { hostname } = new URL(url, 'http://localhost');

  return ['localhost', '127.0.0.1'].includes(hostname)
    ? realFetch(input, init)
    : Promise.reject(new Error(`A test requested ${hostname}`));
};

afterEach(() => {
  cleanup();
});
