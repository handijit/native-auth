// The Turbo Module spec. React Native's Codegen reads this file (package.json `codegenConfig`,
// `jsSrcsDir: "src"`) in the app's build, so it ships to npm as source next to `build/`.
// The JS layer in lib/ maps these raw shapes to the public API; nothing here is public.
import { TurboModuleRegistry } from "react-native";
import type { TurboModule } from "react-native";

/** What the iOS side resolves after an Apple ID authorization ends. */
export type NativeAppleSignInResult = {
  /** "success" or "error". */
  status: string;
  identityToken?: string;
  authorizationCode?: string;
  user?: string;
  email?: string;
  givenName?: string;
  familyName?: string;
  /** ASUserDetectionStatus raw value. */
  realUserStatus?: number;
  /** The `state` Apple echoed back. */
  state?: string;
  /** ASAuthorizationError raw value, when the error came from AuthenticationServices. */
  errorCode?: number;
  /** "inProgress" when another sign-in is still open. */
  reason?: string;
  message?: string;
};

export interface Spec extends TurboModule {
  isAppleSignInAvailable(): Promise<boolean>;
  signInWithApple(
    scopes: ReadonlyArray<string>,
    nonce: string | null,
    state: string | null
  ): Promise<NativeAppleSignInResult>;
  /** Resolves the ASAuthorizationAppleIDProvider.CredentialState raw value. */
  getAppleCredentialState(user: string): Promise<number>;
}

export default TurboModuleRegistry.get<Spec>("HandijitAuth");
