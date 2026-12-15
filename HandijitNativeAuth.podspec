require "json"

package = JSON.parse(File.read(File.join(__dir__, "package.json")))

Pod::Spec.new do |s|
  s.name         = "HandijitNativeAuth"
  s.version      = package["version"]
  s.summary      = package["description"]
  s.homepage     = package["homepage"]
  s.license      = package["license"]
  s.authors      = package["author"]
  s.platforms    = { :ios => min_ios_version_supported }
  s.source       = { :git => "https://github.com/handijit/native-auth.git", :tag => "v#{s.version}" }

  s.source_files = "ios/**/*.{h,m,mm,swift}"
  # The Swift half talks only to Apple frameworks; the ObjC++ half is the Turbo Module.
  s.private_header_files = "ios/**/*.h"
  s.swift_version = "5.9"
  s.frameworks   = "AuthenticationServices", "CryptoKit"

  # React Native's helper: React-Core, the codegen'd spec (ReactCodegen) and the C++ flags.
  install_modules_dependencies(s)
end
