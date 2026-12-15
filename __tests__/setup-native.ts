import { mockNative } from "./native-mock";

jest.mock("../src/NativeHandijitAuth", () => ({
  __esModule: true,
  get default() {
    return mockNative.module;
  },
}));
