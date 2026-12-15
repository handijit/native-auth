# Changelog

One section per version. Headings are `## [x.y.z] - date`: the publish workflow reads the section
of the version being released and uses it as the GitHub Release note.

## [Unreleased]

## [0.1.0] - 2026-12-15

### Added

- First release: Sign in with Apple on iOS as a New Architecture Turbo Module.
  `isAppleSignInAvailable`, `signInWithApple` (raw identity token and authorization code, a
  `success` / `cancelled` / `failed` result with stable error codes, SHA-256 of the nonce sent to
  Apple, `state` checked on return) and `getAppleCredentialState`. Android has no native part and
  answers `unsupported`.

[0.1.0]: https://github.com/handijit/native-auth/releases/tag/v0.1.0
