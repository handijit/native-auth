# @handijitcom/native-auth

Sign in with Apple for bare React Native on the New Architecture. A small Turbo Module (Codegen
spec in TypeScript, Swift on iOS) that returns the raw identity token and authorization code your
API needs, with a result type that tells success, cancellation and failure apart.

- React Native 0.89, React 19, Hermes, New Architecture only. No Expo, no legacy bridge.
- Zero runtime dependencies. Peers: `react`, `react-native`.
- iOS 13+ (React Native 0.89 itself needs iOS 15.1). Android builds without any native part and
  answers "unsupported" (see [Android](#android)).
- The user cancelling is a status, not an error.

## Install

```sh
npm install @handijitcom/native-auth
cd ios && bundle exec pod install
```

The pod is `HandijitNativeAuth`. `pod install` runs React Native's Codegen over the package's spec
(`src/NativeHandijitAuth.ts`), so the app needs no extra step for it.

### iOS capability (required)

Sign in with Apple only works in an app whose App ID has the capability and whose binary carries
the entitlement:

1. In Xcode, select the app target → **Signing & Capabilities** → **+ Capability** → **Sign in
   with Apple**. Xcode adds `com.apple.developer.applesignin` with the value `Default` to the
   target's `.entitlements` file:

   ```xml
   <key>com.apple.developer.applesignin</key>
   <array>
     <string>Default</string>
   </array>
   ```

2. Commit the `.entitlements` file and the project change. With automatic signing Xcode also turns
   the capability on for the App ID; with manual signing, enable **Sign in with Apple** on the App
   ID in the Apple Developer portal and regenerate the provisioning profiles.
3. Test on a device or a simulator signed in to an Apple Account. Without the entitlement Apple
   fails the request with `unknown` (ASAuthorizationError 1000).

## Usage

```tsx
import {
  getAppleCredentialState,
  isAppleSignInAvailable,
  signInWithApple,
} from "@handijitcom/native-auth";

if (await isAppleSignInAvailable()) {
  const nonce = await api.createAppleNonce(); // random, single use, from your server
  const result = await signInWithApple({
    scopes: ["email", "fullName"],
    nonce,
  });

  switch (result.status) {
    case "success":
      await api.post("/api/auth/apple", {
        identityToken: result.identityToken,
        authorizationCode: result.authorizationCode,
        fullName: result.fullName, // only on the first sign-in
      });
      break;
    case "cancelled":
      break; // the user closed the sheet: show nothing
    case "failed":
      showError(result.code); // stable code, see below
      break;
  }
}

// On launch, for a user who signed in with Apple earlier:
const state = await getAppleCredentialState(savedAppleUserId);
if (state === "revoked") signOut();
```

## API

### `isAppleSignInAvailable(): Promise<boolean>`

`true` on iOS 13 and later; `false` on Android and every other platform, without throwing.

### `signInWithApple(options?): Promise<AppleSignInResult>`

| Option   | Type                        | Default                                        |
| -------- | --------------------------- | ---------------------------------------------- |
| `scopes` | `("email" \| "fullName")[]` | `["email", "fullName"]`; `[]` asks for neither |
| `nonce`  | `string`                    | none                                           |
| `state`  | `string`                    | none                                           |

Resolves one of:

```ts
| { status: "success"; identityToken: string; authorizationCode: string; user: string;
    email?: string; fullName?: { givenName?: string; familyName?: string };
    realUserStatus?: "unsupported" | "unknown" | "likelyReal" }
| { status: "cancelled" }
| { status: "failed"; code: AppleSignInErrorCode; message: string }
```

- `identityToken` is the raw JWT Apple signed; its `aud` is the app's bundle id. The server
  verifies it against Apple's keys.
- `authorizationCode` is the raw single-use code (valid for five minutes). The server exchanges it
  at Apple's token endpoint, which it also needs to revoke the user's tokens when the account is
  unlinked or deleted. Ask for a fresh one (sign in again) right before those flows.
- `user` is Apple's stable identifier for the user within your team; keep it to check the
  credential state later.
- Apple shares `email` and `fullName` only on the user's **first** authorization of the app. Send
  them to the server then; later sign-ins leave them out.
- It never rejects for a cancelled or failed sign-in. It throws a `TypeError` only for invalid
  options (unknown scope, empty `nonce` or `state`, a non-object), and an `Error` on iOS when the
  native module is not linked (run `pod install` and rebuild).

**Error codes** (`AppleSignInErrorCode`):

| Code              | When                                                                            |
| ----------------- | ------------------------------------------------------------------------------- |
| `failed`          | Apple's authorization failed (ASAuthorizationError `failed`)                    |
| `invalidResponse` | Apple's response was invalid, or it lacked the token, code or user              |
| `notHandled`      | No handler took the request                                                     |
| `notInteractive`  | The request needed a UI that could not be shown                                 |
| `unknown`         | Any other error, including a missing entitlement and codes Apple adds later     |
| `unsupported`     | Not iOS (Android, web, desktop)                                                 |
| `inProgress`      | Another Sign in with Apple sheet is still open                                  |
| `stateMismatch`   | `state` was sent and Apple returned a different one (compared in constant time) |

ASAuthorizationError `canceled` is not in the list: it becomes `{ status: "cancelled" }`.

### `getAppleCredentialState(user): Promise<AppleCredentialState>`

`"authorized" | "revoked" | "notFound" | "transferred"` for the given `user`. Rejects with a
`TypeError` for an empty `user`, on platforms other than iOS, and when Apple cannot answer (for
example offline). Check `isAppleSignInAvailable()` first.

## Nonce

Pass the **raw** nonce. As Apple requires, the module sends its SHA-256 (lowercase hex of the UTF-8
bytes) as the request's nonce, so the identity token's `nonce` claim holds the hash. The server
checks `nonce == sha256_hex(rawNonce)` and that the raw nonce is one it issued and has not seen
before. The hashing runs in Swift (CryptoKit): Hermes has no WebCrypto.

## Android

Android has no native part in 0.1.0, by design: Sign in with Apple has no Android SDK (Apple's
route there is a web flow), so a Kotlin stub would only add a Gradle module, Codegen and an
autolinked package to every Android build in order to return "unsupported". Without an `android/`
folder, autolinking skips the package and the JS layer answers instead:

- `isAppleSignInAvailable()` → `false`
- `signInWithApple()` → `{ status: "failed", code: "unsupported", message }`
- `getAppleCredentialState()` → rejects

Hide the Apple button on Android. The Android side arrives with the features that need it (the
system-browser auth session).

## Development

`npm run verify` runs lint, typecheck, Jest (100% coverage of `lib/`, native module mocked), the
build, the build checks and publint / attw. It does not compile the native code. Before a release
that touches `ios/` or the spec, build a throwaway app against the packed tarball:

```sh
npx @react-native-community/cli@21.1.2 init Host --version 0.89.0 --skip-git-init --install-pods false
cd Host && npm install /path/to/handijitcom-native-auth-<version>.tgz
cd ios && bundle config set --local path vendor/bundle && bundle install && bundle exec pod install
xcodebuild -workspace Host.xcworkspace -scheme Host -sdk iphonesimulator \
  -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build
cd ../android && ./gradlew assembleDebug
```

## License

MIT © Han Dijit
