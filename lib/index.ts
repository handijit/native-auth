// The public API of @handijitcom/native-auth. Holds no logic.
import getAppleCredentialState from "./modules/get-apple-credential-state";
import isAppleSignInAvailable from "./modules/is-apple-sign-in-available";
import signInWithApple from "./modules/sign-in-with-apple";
import type {
  AppleCredentialState,
  AppleFullName,
  AppleRealUserStatus,
  AppleSignInErrorCode,
  AppleSignInOptions,
  AppleSignInResult,
  AppleSignInScope,
  AppleSignInSuccess,
} from "./types";

export { getAppleCredentialState, isAppleSignInAvailable, signInWithApple };
export type {
  AppleCredentialState,
  AppleFullName,
  AppleRealUserStatus,
  AppleSignInErrorCode,
  AppleSignInOptions,
  AppleSignInResult,
  AppleSignInScope,
  AppleSignInSuccess,
};
