import type { NativeAppleSignInResult } from "../../src/NativeHandijitAuth";
import { constantTimeEqual } from "../helpers/constant-time-equal.helper";
import { getAppleModule } from "../helpers/native.helper";
import type {
  AppleFullName,
  AppleRealUserStatus,
  AppleSignInErrorCode,
  AppleSignInOptions,
  AppleSignInResult,
  AppleSignInScope,
  AppleSignInSuccess,
} from "../types";

const SCOPES: ReadonlyArray<AppleSignInScope> = ["email", "fullName"];

// ASAuthorizationError.Code raw values. 1001 (canceled) is the `cancelled` status, not an error;
// codes Apple adds later (passkey import and export, 1006+) fall to `unknown`.
const ERROR_CODES: Record<number, AppleSignInErrorCode> = {
  1000: "unknown",
  1002: "invalidResponse",
  1003: "notHandled",
  1004: "failed",
  1005: "notInteractive",
};
const CANCELED = 1001;

// ASUserDetectionStatus raw values.
const REAL_USER_STATUSES: Record<number, AppleRealUserStatus> = {
  0: "unsupported",
  1: "unknown",
  2: "likelyReal",
};

const failed = (
  code: AppleSignInErrorCode,
  message: string
): AppleSignInResult => ({ status: "failed", code, message });

const filled = (value: string | undefined): value is string =>
  typeof value === "string" && value.length > 0;

const readScopes = (
  scopes: AppleSignInOptions["scopes"]
): AppleSignInScope[] => {
  if (scopes === undefined) return [...SCOPES];
  if (!Array.isArray(scopes)) {
    throw new TypeError(
      `signInWithApple: expected scopes to be an array, received ${typeof scopes}`
    );
  }
  for (const scope of scopes as unknown[]) {
    if (!SCOPES.includes(scope as AppleSignInScope)) {
      throw new TypeError(
        `signInWithApple: unknown scope ${JSON.stringify(scope)}; use "email" or "fullName"`
      );
    }
  }
  return SCOPES.filter((scope) => scopes.includes(scope));
};

const readText = (
  name: "nonce" | "state",
  value: string | undefined
): string | null => {
  if (value === undefined) return null;
  if (typeof value !== "string" || value.length === 0) {
    throw new TypeError(
      `signInWithApple: expected ${name} to be a non-empty string, received ${value === "" ? "an empty string" : typeof value}`
    );
  }
  return value;
};

const toSuccess = (
  raw: NativeAppleSignInResult,
  state: string | null
): AppleSignInResult => {
  const { identityToken, authorizationCode, user } = raw;
  if (!filled(identityToken) || !filled(authorizationCode) || !filled(user)) {
    return failed(
      "invalidResponse",
      "Apple returned a credential without an identity token, authorization code or user"
    );
  }
  if (state !== null && !constantTimeEqual(raw.state ?? "", state)) {
    return failed(
      "stateMismatch",
      "The state Apple returned does not match the one sent"
    );
  }
  const result: AppleSignInSuccess = {
    status: "success",
    identityToken,
    authorizationCode,
    user,
  };
  if (filled(raw.email)) result.email = raw.email;
  const fullName: AppleFullName = {};
  if (filled(raw.givenName)) fullName.givenName = raw.givenName;
  if (filled(raw.familyName)) fullName.familyName = raw.familyName;
  if (fullName.givenName !== undefined || fullName.familyName !== undefined) {
    result.fullName = fullName;
  }
  const realUserStatus =
    raw.realUserStatus === undefined
      ? undefined
      : REAL_USER_STATUSES[raw.realUserStatus];
  if (realUserStatus !== undefined) result.realUserStatus = realUserStatus;
  return result;
};

const toResult = (
  raw: NativeAppleSignInResult,
  state: string | null
): AppleSignInResult => {
  if (raw.status === "success") return toSuccess(raw, state);
  const message = raw.message ?? "Sign in with Apple failed";
  if (raw.reason === "inProgress") return failed("inProgress", message);
  if (raw.errorCode === CANCELED) return { status: "cancelled" };
  return failed(
    (raw.errorCode === undefined ? undefined : ERROR_CODES[raw.errorCode]) ??
      "unknown",
    message
  );
};

/**
 * Opens the Sign in with Apple sheet. Resolves `success`, `cancelled` (the user closed the sheet;
 * not an error) or `failed` with a stable code; off iOS it resolves `failed` / `unsupported`.
 * Throws a TypeError only for invalid options.
 */
const signInWithApple = async (
  options: AppleSignInOptions = {}
): Promise<AppleSignInResult> => {
  if (typeof options !== "object" || options === null) {
    throw new TypeError(
      `signInWithApple: expected an options object, received ${options === null ? "null" : typeof options}`
    );
  }
  const scopes = readScopes(options.scopes);
  const nonce = readText("nonce", options.nonce);
  const state = readText("state", options.state);

  const module = getAppleModule();
  if (module === null) {
    return failed(
      "unsupported",
      "Sign in with Apple is available only on iOS 13 and later"
    );
  }
  try {
    return toResult(await module.signInWithApple(scopes, nonce, state), state);
  } catch (error) {
    // The iOS side resolves every outcome; a rejection is a bridge failure the app cannot fix.
    return failed(
      "unknown",
      error instanceof Error ? error.message : String(error)
    );
  }
};

export default signInWithApple;
