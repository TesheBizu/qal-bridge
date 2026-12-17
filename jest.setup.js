/* eslint-env jest */
// The native key-value store does not exist in tests; a Map stands in for it.
jest.mock('expo-sqlite/localStorage/install', () => {
  const saved = new Map();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => saved.get(key) ?? null,
      setItem: (key, value) => void saved.set(key, String(value)),
      removeItem: (key) => void saved.delete(key),
      clear: () => saved.clear(),
    },
  });
  return {};
});

// No test needs real notifications; daily-word.test.tsx replaces this with its own.
jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  getLastNotificationResponse: jest.fn(() => null),
}));
