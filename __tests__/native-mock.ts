import type { NativeAppleSignInResult, Spec } from "../src/NativeHandijitAuth";

/** The mocked iOS module; `module` is null to play an app that did not link it. */
export const mockNative: {
  module: jest.Mocked<
    Pick<
      Spec,
      "isAppleSignInAvailable" | "signInWithApple" | "getAppleCredentialState"
    >
  > | null;
} = { module: null };

export const createModule = () => ({
  isAppleSignInAvailable: jest.fn<Promise<boolean>, []>(),
  signInWithApple: jest.fn<
    Promise<NativeAppleSignInResult>,
    [ReadonlyArray<string>, string | null, string | null]
  >(),
  getAppleCredentialState: jest.fn<Promise<number>, [string]>(),
});
