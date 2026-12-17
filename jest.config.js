/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  setupFiles: ['./jest.setup.js'],
  // As in tsconfig.json: pictures are outside `src`.
  moduleNameMapper: { '^@/assets/(.*)$': '<rootDir>/assets/$1' },
  testMatch: ['**/__tests__/**/*.test.ts?(x)'],
  collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/app/**/_layout.tsx'],
};
