import { Platform } from "react-native";
import NativeHandijitAuth from "../../src/NativeHandijitAuth";
import type { Spec } from "../../src/NativeHandijitAuth";

/** The iOS module, or null where Sign in with Apple has no native side (Android and the rest). */
export const getAppleModule = (): Spec | null => {
  if (Platform.OS !== "ios") return null;
  // On iOS a missing module is a setup error in the app, not a platform without the feature.
  if (!NativeHandijitAuth) {
    throw new Error(
      "@handijitcom/native-auth: the native module HandijitAuth is not linked. Run `bundle exec pod install` in ios/ and rebuild the app (New Architecture only)."
    );
  }
  return NativeHandijitAuth;
};
