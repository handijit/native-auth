import { getAppleModule } from "../helpers/native.helper";

/** True only on iOS 13 and later; false, without throwing, on Android and other platforms. */
const isAppleSignInAvailable = async (): Promise<boolean> => {
  const module = getAppleModule();
  return module === null ? false : module.isAppleSignInAvailable();
};

export default isAppleSignInAvailable;
