#import "HandijitAuth.h"

// The Swift half's generated header: a quoted import for static pods, the module path when the
// app links pods as frameworks (USE_FRAMEWORKS).
#if __has_include(<HandijitNativeAuth/HandijitNativeAuth-Swift.h>)
#import <HandijitNativeAuth/HandijitNativeAuth-Swift.h>
#else
#import "HandijitNativeAuth-Swift.h"
#endif

@implementation HandijitAuth {
  HandijitAuthImpl *_impl;
}

+ (NSString *)moduleName
{
  return @"HandijitAuth";
}

- (instancetype)init
{
  if (self = [super init]) {
    _impl = [HandijitAuthImpl new];
  }
  return self;
}

- (void)isAppleSignInAvailable:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  resolve(@([_impl isAppleSignInAvailable]));
}

- (void)signInWithApple:(NSArray *)scopes
                  nonce:(NSString *_Nullable)nonce
                  state:(NSString *_Nullable)state
                resolve:(RCTPromiseResolveBlock)resolve
                 reject:(RCTPromiseRejectBlock)reject
{
  [_impl signInWithAppleWithScopes:scopes
                             nonce:nonce
                             state:state
                        completion:^(NSDictionary<NSString *, id> *result) {
                          resolve(result);
                        }];
}

- (void)getAppleCredentialState:(NSString *)user
                        resolve:(RCTPromiseResolveBlock)resolve
                         reject:(RCTPromiseRejectBlock)reject
{
  [_impl getAppleCredentialStateWithUser:user
      resolve:^(NSNumber *state) {
        resolve(state);
      }
      reject:^(NSString *code, NSError *error) {
        reject(code, error.localizedDescription, error);
      }];
}

- (std::shared_ptr<facebook::react::TurboModule>)getTurboModule:
    (const facebook::react::ObjCTurboModule::InitParams &)params
{
  return std::make_shared<facebook::react::NativeHandijitAuthSpecJSI>(params);
}

@end
