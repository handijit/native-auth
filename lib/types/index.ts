/** A piece of the user's data the app asks Apple for. Apple shares it only on the first sign-in. */
export type AppleSignInScope = "email" | "fullName";

/** Options of `signInWithApple`. */
export type AppleSignInOptions = {
  /** Defaults to `["email", "fullName"]`; pass `[]` to ask for neither. */
  scopes?: ReadonlyArray<AppleSignInScope>;
  /** Raw nonce; Apple receives its SHA-256 (lowercase hex) and puts that in the token's `nonce` claim. */
  nonce?: string;
  /** Opaque value Apple echoes back; a mismatch fails the sign-in with `stateMismatch`. */
  state?: string;
};

/** The name the user chose to share. */
export type AppleFullName = {
  givenName?: string;
  familyName?: string;
};

/** Apple's estimate of whether the user is a real person (ASUserDetectionStatus). */
export type AppleRealUserStatus = "unsupported" | "unknown" | "likelyReal";

/** Why a sign-in failed. `cancelled` is not among them: the user cancelling is its own status. */
export type AppleSignInErrorCode =
  | "failed"
  | "invalidResponse"
  | "notHandled"
  | "notInteractive"
  | "unknown"
  | "unsupported"
  | "inProgress"
  | "stateMismatch";

/** A completed sign-in. Send `identityToken` (and, for unlink or delete, `authorizationCode`) to the API. */
export type AppleSignInSuccess = {
  status: "success";
  /** The identity JWT; its `aud` is the app's bundle id. */
  identityToken: string;
  /** Single-use code, valid for five minutes, that the API exchanges or revokes with Apple. */
  authorizationCode: string;
  /** Apple's stable user identifier for this team. */
  user: string;
  email?: string;
  fullName?: AppleFullName;
  realUserStatus?: AppleRealUserStatus;
};

/** The outcome of `signInWithApple`; it never rejects for a cancelled or failed sign-in. */
export type AppleSignInResult =
  | AppleSignInSuccess
  | { status: "cancelled" }
  | { status: "failed"; code: AppleSignInErrorCode; message: string };

/** Where an Apple ID credential stands for this app. */
export type AppleCredentialState =
  "authorized" | "revoked" | "notFound" | "transferred";
