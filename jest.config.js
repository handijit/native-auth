// Jest, not Vitest: React Native's own test environment (istisna: NPM_PACKAGE §1/§12 Vitest →
// Jest for React Native packages; gerekçe: RN's Flow sources and native module mocks only run
// under @react-native/jest-preset; sahibin kararı, 15 Aralık 2026).
module.exports = {
  preset: "@react-native/jest-preset",
  // Every test runs against a mocked iOS module (__tests__/native-mock.ts).
  setupFilesAfterEnv: ["<rootDir>/__tests__/setup-native.ts"],
  testMatch: ["<rootDir>/__tests__/**/*.test.ts"],
  // Undoes jest.replaceProperty(Platform, "OS", …) after each test.
  restoreMocks: true,
  transformIgnorePatterns: [
    "node_modules/(?!((jest-)?react-native|@react-native(-community)?)/)",
  ],
  // The spec is a declaration Codegen reads; the native side behind it is mocked in every test.
  collectCoverageFrom: ["lib/**/*.ts", "!lib/index.ts", "!lib/types/**"],
  coverageThreshold: {
    global: { lines: 100, functions: 100, branches: 100, statements: 100 },
  },
};
