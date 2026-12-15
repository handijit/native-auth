import { Platform } from "react-native";
import { signInWithApple } from "../lib";
import { createModule, mockNative } from "./native-mock";

const SUCCESS = {
  status: "success",
  identityToken: "header.payload.signature",
  authorizationCode: "c0de",
  user: "001234.abcd.1234",
};

let native: ReturnType<typeof createModule>;

beforeEach(() => {
  native = createModule();
  mockNative.module = native;
});

describe("signInWithApple: success mapping", () => {
  it("returns the raw token, code and user, with email, name and real-user status", async () => {
    native.signInWithApple.mockResolvedValue({
      ...SUCCESS,
      email: "a@privaterelay.appleid.com",
      givenName: "Ayşe",
      familyName: "Yılmaz",
      realUserStatus: 2,
    });

    await expect(signInWithApple()).resolves.toEqual({
      status: "success",
      identityToken: "header.payload.signature",
      authorizationCode: "c0de",
      user: "001234.abcd.1234",
      email: "a@privaterelay.appleid.com",
      fullName: { givenName: "Ayşe", familyName: "Yılmaz" },
      realUserStatus: "likelyReal",
    });
  });

  it("leaves out what Apple did not share (later sign-ins carry no email or name)", async () => {
    native.signInWithApple.mockResolvedValue({
      ...SUCCESS,
      email: "",
      givenName: "",
    });

    await expect(signInWithApple()).resolves.toEqual({
      status: "success",
      identityToken: SUCCESS.identityToken,
      authorizationCode: SUCCESS.authorizationCode,
      user: SUCCESS.user,
    });
  });

  it("keeps a family name on its own", async () => {
    native.signInWithApple.mockResolvedValue({
      ...SUCCESS,
      familyName: "Kaya",
    });

    const result = await signInWithApple();
    expect(result).toMatchObject({ fullName: { familyName: "Kaya" } });
    expect(result).not.toHaveProperty("fullName.givenName");
  });

  it.each([
    [0, "unsupported"],
    [1, "unknown"],
    [2, "likelyReal"],
  ])("maps real-user status %i to %s", async (raw, expected) => {
    native.signInWithApple.mockResolvedValue({
      ...SUCCESS,
      realUserStatus: raw,
    });

    await expect(signInWithApple()).resolves.toMatchObject({
      realUserStatus: expected,
    });
  });

  it("drops a real-user status it does not know", async () => {
    native.signInWithApple.mockResolvedValue({ ...SUCCESS, realUserStatus: 9 });

    expect(await signInWithApple()).not.toHaveProperty("realUserStatus");
  });

  it.each(["identityToken", "authorizationCode", "user"] as const)(
    "fails with invalidResponse when %s is missing",
    async (field) => {
      native.signInWithApple.mockResolvedValue({
        ...SUCCESS,
        [field]: undefined,
      });

      await expect(signInWithApple()).resolves.toMatchObject({
        status: "failed",
        code: "invalidResponse",
      });
    }
  );
});

describe("signInWithApple: arguments to the native side", () => {
  beforeEach(() => {
    native.signInWithApple.mockResolvedValue(SUCCESS);
  });

  it("asks for email and full name by default, without nonce or state", async () => {
    await signInWithApple();

    expect(native.signInWithApple).toHaveBeenCalledWith(
      ["email", "fullName"],
      null,
      null
    );
  });

  it("passes the scopes in a fixed order, once each, and the raw nonce (hashed natively)", async () => {
    await signInWithApple({
      scopes: ["fullName", "email", "fullName"],
      nonce: "raw-nonce",
    });

    expect(native.signInWithApple).toHaveBeenCalledWith(
      ["email", "fullName"],
      "raw-nonce",
      null
    );
  });

  it("asks for nothing with an empty scope list", async () => {
    await signInWithApple({ scopes: [] });

    expect(native.signInWithApple).toHaveBeenCalledWith([], null, null);
  });

  it("succeeds when Apple echoes the state", async () => {
    native.signInWithApple.mockResolvedValue({ ...SUCCESS, state: "s-1" });

    await expect(signInWithApple({ state: "s-1" })).resolves.toMatchObject({
      status: "success",
    });
    expect(native.signInWithApple).toHaveBeenCalledWith(
      ["email", "fullName"],
      null,
      "s-1"
    );
  });

  it.each([["s-2"], ["s-10"], [undefined]])(
    "fails with stateMismatch when Apple returns %p for s-1",
    async (returned) => {
      native.signInWithApple.mockResolvedValue({ ...SUCCESS, state: returned });

      await expect(signInWithApple({ state: "s-1" })).resolves.toMatchObject({
        status: "failed",
        code: "stateMismatch",
      });
    }
  );
});

describe("signInWithApple: errors and cancellation", () => {
  it("treats ASAuthorizationError.canceled as the cancelled status, not an error", async () => {
    native.signInWithApple.mockResolvedValue({
      status: "error",
      errorCode: 1001,
      message: "The operation couldn't be completed.",
    });

    await expect(signInWithApple()).resolves.toEqual({ status: "cancelled" });
  });

  it.each([
    [1000, "unknown"],
    [1002, "invalidResponse"],
    [1003, "notHandled"],
    [1004, "failed"],
    [1005, "notInteractive"],
    [1006, "unknown"],
    [-1, "unknown"],
  ])("maps ASAuthorizationError %i to %s", async (errorCode, code) => {
    native.signInWithApple.mockResolvedValue({
      status: "error",
      errorCode,
      message: "boom",
    });

    await expect(signInWithApple()).resolves.toEqual({
      status: "failed",
      code,
      message: "boom",
    });
  });

  it("maps an error outside AuthenticationServices to unknown with a default message", async () => {
    native.signInWithApple.mockResolvedValue({ status: "error" });

    await expect(signInWithApple()).resolves.toEqual({
      status: "failed",
      code: "unknown",
      message: "Sign in with Apple failed",
    });
  });

  it("reports a second sheet while one is open as inProgress", async () => {
    native.signInWithApple.mockResolvedValue({
      status: "error",
      reason: "inProgress",
      message: "busy",
    });

    await expect(signInWithApple()).resolves.toEqual({
      status: "failed",
      code: "inProgress",
      message: "busy",
    });
  });

  it.each([
    [new Error("bridge down"), "bridge down"],
    ["text", "text"],
  ])(
    "turns a native rejection (%p) into failed / unknown",
    async (rejection, message) => {
      native.signInWithApple.mockRejectedValue(rejection);

      await expect(signInWithApple()).resolves.toEqual({
        status: "failed",
        code: "unknown",
        message,
      });
    }
  );
});

describe("signInWithApple: argument validation", () => {
  it.each([
    [null, "expected an options object, received null"],
    ["email", "expected an options object, received string"],
    [{ scopes: "email" }, "expected scopes to be an array, received string"],
    [{ scopes: ["phone"] }, 'unknown scope "phone"; use "email" or "fullName"'],
    [
      { nonce: "" },
      "expected nonce to be a non-empty string, received an empty string",
    ],
    [{ state: 42 }, "expected state to be a non-empty string, received number"],
  ])(
    "rejects %p with a TypeError before reaching the native side",
    async (options, message) => {
      await expect(
        signInWithApple(
          options as unknown as Parameters<typeof signInWithApple>[0]
        )
      ).rejects.toThrow(new TypeError(`signInWithApple: ${message}`));
      expect(native.signInWithApple).not.toHaveBeenCalled();
    }
  );
});

describe("signInWithApple: platforms", () => {
  it("resolves failed / unsupported on Android without touching a native module", async () => {
    jest.replaceProperty(Platform, "OS", "android");
    mockNative.module = null;

    await expect(signInWithApple()).resolves.toEqual({
      status: "failed",
      code: "unsupported",
      message: "Sign in with Apple is available only on iOS 13 and later",
    });
  });

  it("still validates its options on Android", async () => {
    jest.replaceProperty(Platform, "OS", "android");

    await expect(
      signInWithApple({ scopes: ["phone" as "email"] })
    ).rejects.toThrow(TypeError);
  });

  it("throws a setup error on iOS when the module is not linked", async () => {
    mockNative.module = null;

    await expect(signInWithApple()).rejects.toThrow(
      "the native module HandijitAuth is not linked"
    );
  });
});
