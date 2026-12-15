// Checks the build: it imports only React Native, the ES module and CommonJS files export the same
// names, every path package.json promises exists, and the native parts the app's build reads (the
// Codegen spec, the podspec, the iOS sources) are in the published files. React Native's sources do
// not load in Node, so the names are read from the files instead of importing them.
import { existsSync, readFileSync, readdirSync } from "node:fs";

const ALLOWED = [/^react-native$/];
const failures = [];

const esm = readFileSync("build/index.mjs", "utf8");
const cjs = readFileSync("build/index.cjs", "utf8");
const specifiers = new Set([
  ...[...esm.matchAll(/^import\s[\s\S]*?from\s+["']([^"']+)["'];?$/gm)].map(
    (m) => m[1]
  ),
  ...[...esm.matchAll(/^import\s+["']([^"']+)["'];?$/gm)].map((m) => m[1]),
  ...[...cjs.matchAll(/require\(["']([^"']+)["']\)/g)].map((m) => m[1]),
]);
for (const specifier of specifiers) {
  if (!ALLOWED.some((pattern) => pattern.test(specifier))) {
    failures.push(
      `build/index: imports "${specifier}", which an app may not have`
    );
  }
}

const esmNames = (
  /export \{([^}]*)\};?\s*(\/\/# sourceMappingURL=.*)?\s*$/.exec(esm)?.[1] ?? ""
)
  .split(",")
  .map((part) =>
    part
      .trim()
      .split(/\s+as\s+/)
      .pop()
  )
  .filter(Boolean)
  .sort();
const cjsNames = [...cjs.matchAll(/^exports\.([A-Za-z_$][\w$]*) = /gm)]
  .map((m) => m[1])
  .sort();
if (
  esmNames.length === 0 ||
  JSON.stringify(esmNames) !== JSON.stringify(cjsNames)
) {
  failures.push(
    `ESM and CJS export different names:\n  esm ${esmNames.join(", ")}\n  cjs ${cjsNames.join(", ")}`
  );
}

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const paths = new Set([pkg.main, pkg.module, pkg.types, pkg["react-native"]]);
const walk = (node) => {
  if (typeof node === "string") paths.add(node);
  else if (node && typeof node === "object") Object.values(node).forEach(walk);
};
walk(pkg.exports);
for (const path of paths) {
  if (path && !existsSync(path))
    failures.push(`package.json promises ${path}, which is not built`);
}

const files = pkg.files ?? [];
const codegenDir = pkg.codegenConfig?.jsSrcsDir?.replace(/^\.\//, "");
const podspecs = readdirSync(".").filter((file) => file.endsWith(".podspec"));
if (!codegenDir || !files.includes(codegenDir)) {
  failures.push(
    `codegenConfig.jsSrcsDir (${codegenDir}) is not in package.json files`
  );
} else if (
  !readdirSync(codegenDir).some((file) => /^Native\w+\.ts$/.test(file))
) {
  failures.push(`${codegenDir}/ has no Native*.ts spec for Codegen`);
}
if (podspecs.length !== 1 || !files.includes(podspecs[0])) {
  failures.push("exactly one podspec must exist and be in package.json files");
}
if (!files.includes("ios")) failures.push("ios/ is not in package.json files");

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exit(1);
}
console.log(
  `verify-build: ${esmNames.length} exports, imports limited to react-native, every promised path exists, spec and podspec shipped`
);
