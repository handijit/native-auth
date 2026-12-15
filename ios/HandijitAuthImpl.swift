import AuthenticationServices
import CryptoKit
import Foundation
import UIKit

/// Sign in with Apple for the HandijitAuth Turbo Module. HandijitAuth.mm owns the bridge; this
/// class owns AuthenticationServices. Every sign-in outcome resolves (never rejects), so the JS
/// layer maps cancellation and failures to stable codes.
@objc(HandijitAuthImpl)
public final class HandijitAuthImpl: NSObject {
  private var pending: AppleSignInFlow?

  @objc public func isAppleSignInAvailable() -> Bool {
    if #available(iOS 13.0, *) { return true }
    return false
  }

  @objc public func signInWithApple(
    scopes: [String],
    nonce: String?,
    state: String?,
    completion: @escaping ([String: Any]) -> Void
  ) {
    DispatchQueue.main.async {
      // One sheet at a time: ASAuthorizationController would fail the second one anyway, and the
      // first flow's delegate must stay alive until it ends.
      if self.pending != nil {
        completion([
          "status": "error",
          "reason": "inProgress",
          "message": "Another Sign in with Apple request is still open",
        ])
        return
      }
      let request = ASAuthorizationAppleIDProvider().createRequest()
      request.requestedScopes = scopes.compactMap { scope in
        switch scope {
        case "email": return .email
        case "fullName": return .fullName
        default: return nil
        }
      }
      // Apple requires the SHA-256 of the nonce; the identity token's `nonce` claim carries it.
      if let nonce { request.nonce = Self.sha256Hex(nonce) }
      if let state { request.state = state }

      // The flow holds self only until it finishes and clears `pending`, which ends the cycle.
      let flow = AppleSignInFlow { result in
        self.pending = nil
        completion(result)
      }
      self.pending = flow
      flow.start(request)
    }
  }

  @objc public func getAppleCredentialState(
    user: String,
    resolve: @escaping (NSNumber) -> Void,
    reject: @escaping (String, Error) -> Void
  ) {
    ASAuthorizationAppleIDProvider().getCredentialState(forUserID: user) { state, error in
      if let error {
        reject("credential_state_failed", error)
        return
      }
      resolve(NSNumber(value: state.rawValue))
    }
  }

  private static func sha256Hex(_ value: String) -> String {
    SHA256.hash(data: Data(value.utf8)).map { String(format: "%02x", $0) }.joined()
  }
}

/// One ASAuthorizationController run: its delegate and presentation context provider.
private final class AppleSignInFlow: NSObject, ASAuthorizationControllerDelegate,
  ASAuthorizationControllerPresentationContextProviding
{
  private let completion: ([String: Any]) -> Void
  private var controller: ASAuthorizationController?

  init(completion: @escaping ([String: Any]) -> Void) {
    self.completion = completion
  }

  func start(_ request: ASAuthorizationAppleIDRequest) {
    let controller = ASAuthorizationController(authorizationRequests: [request])
    controller.delegate = self
    controller.presentationContextProvider = self
    self.controller = controller
    controller.performRequests()
  }

  func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
    let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
    // The sheet belongs on the scene the user is looking at.
    let windows = (scenes.filter { $0.activationState == .foregroundActive }
      + scenes.filter { $0.activationState != .foregroundActive })
      .flatMap(\.windows)
    return windows.first(where: \.isKeyWindow) ?? windows.first ?? ASPresentationAnchor()
  }

  func authorizationController(
    controller: ASAuthorizationController,
    didCompleteWithAuthorization authorization: ASAuthorization
  ) {
    guard let credential = authorization.credential as? ASAuthorizationAppleIDCredential else {
      finish([
        "status": "error",
        "errorCode": ASAuthorizationError.Code.invalidResponse.rawValue,
        "message": "Apple returned a credential that is not an Apple ID credential",
      ])
      return
    }
    var result: [String: Any] = [
      "status": "success",
      "user": credential.user,
      "realUserStatus": credential.realUserStatus.rawValue,
    ]
    if let token = credential.identityToken {
      result["identityToken"] = String(data: token, encoding: .utf8)
    }
    if let code = credential.authorizationCode {
      result["authorizationCode"] = String(data: code, encoding: .utf8)
    }
    if let email = credential.email { result["email"] = email }
    if let givenName = credential.fullName?.givenName { result["givenName"] = givenName }
    if let familyName = credential.fullName?.familyName { result["familyName"] = familyName }
    if let state = credential.state { result["state"] = state }
    finish(result)
  }

  func authorizationController(
    controller: ASAuthorizationController,
    didCompleteWithError error: Error
  ) {
    let nsError = error as NSError
    var result: [String: Any] = [
      "status": "error",
      "message": nsError.localizedDescription,
    ]
    if nsError.domain == ASAuthorizationError.errorDomain {
      result["errorCode"] = nsError.code
    }
    finish(result)
  }

  private func finish(_ result: [String: Any]) {
    controller = nil
    completion(result)
  }
}
