import { afterEach, vi } from 'vitest';

// Some tests (e.g. the photo pipeline) run in the Node environment, without a DOM.
if (typeof window !== 'undefined') {
  await import('@testing-library/jest-dom/vitest');
  const { cleanup } = await import('@testing-library/react');

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    document.documentElement.className = '';
    delete document.documentElement.dataset.intro;
  });

  // jsdom doesn't implement these browser APIs.
  window.matchMedia ??= (query) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  });

  globalThis.IntersectionObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };

  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}
