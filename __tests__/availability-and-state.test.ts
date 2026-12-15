import { Platform } from "react-native";
import { getAppleCredentialState, isAppleSignInAvailable } from "../lib";
import { createModule, mockNative } from "./native-mock";

let native: ReturnType<typeof createModule>;

beforeEach(() => {
  native = createModule();
  mockNative.module = native;
});

describe("isAppleSignInAvailable", () => {
  it("returns what the iOS module says", async () => {
    native.isAppleSignInAvailable.mockResolvedValue(true);

    await expect(isAppleSignInAvailable()).resolves.toBe(true);
  });

  it.each(["android", "web", "windows"] as const)(
    "returns false on %s without throwing",
    async (os) => {
      jest.replaceProperty(Platform, "OS", os);
      mockNative.module = null;

      await expect(isAppleSignInAvailable()).resolves.toBe(false);
    }
  );

  it("throws a setup error on iOS when the module is not linked", async () => {
    mockNative.module = null;

    await expect(isAppleSignInAvailable()).rejects.toThrow(
      "bundle exec pod install"
    );
  });
});

describe("getAppleCredentialState", () => {
  it.each([
    [0, "revoked"],
    [1, "authorized"],
    [2, "notFound"],
    [3, "transferred"],
  ])("maps credential state %i to %s", async (raw, expected) => {
    native.getAppleCredentialState.mockResolvedValue(raw);

    await expect(getAppleCredentialState("001234.abcd")).resolves.toBe(
      expected
    );
    expect(native.getAppleCredentialState).toHaveBeenCalledWith("001234.abcd");
  });

  it("rejects a state it does not know", async () => {
    native.getAppleCredentialState.mockResolvedValue(7);

    await expect(getAppleCredentialState("u")).rejects.toThrow(
      "unknown credential state 7"
    );
  });

  it("passes a native rejection through", async () => {
    native.getAppleCredentialState.mockRejectedValue(new Error("no network"));

    await expect(getAppleCredentialState("u")).rejects.toThrow("no network");
  });

  it.each([
    ["", "an empty string"],
    [undefined, "undefined"],
    [42, "number"],
  ])("rejects user %p with a TypeError", async (user, received) => {
    await expect(getAppleCredentialState(user as string)).rejects.toThrow(
      new TypeError(
        `getAppleCredentialState: expected a non-empty user identifier, received ${received}`
      )
    );
  });

  it("rejects on Android, where there is no Apple credential to ask about", async () => {
    jest.replaceProperty(Platform, "OS", "android");

    await expect(getAppleCredentialState("u")).rejects.toThrow(
      "available only on iOS 13 and later"
    );
  });
});
