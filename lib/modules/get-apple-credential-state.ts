import { getAppleModule } from "../helpers/native.helper";
import type { AppleCredentialState } from "../types";

// ASAuthorizationAppleIDProvider.CredentialState raw values.
const STATES: Record<number, AppleCredentialState> = {
  0: "revoked",
  1: "authorized",
  2: "notFound",
  3: "transferred",
};

/** Asks Apple where the credential of `user` stands. Rejects off iOS and when Apple cannot answer. */
const getAppleCredentialState = async (
  user: string
): Promise<AppleCredentialState> => {
  if (typeof user !== "string" || user.length === 0) {
    throw new TypeError(
      `getAppleCredentialState: expected a non-empty user identifier, received ${user === "" ? "an empty string" : typeof user}`
    );
  }
  const module = getAppleModule();
  if (module === null) {
    throw new Error(
      "getAppleCredentialState: Sign in with Apple is available only on iOS 13 and later"
    );
  }
  const raw = await module.getAppleCredentialState(user);
  const state = STATES[raw];
  if (state === undefined) {
    throw new Error(
      `getAppleCredentialState: unknown credential state ${String(raw)}`
    );
  }
  return state;
};

export default getAppleCredentialState;
