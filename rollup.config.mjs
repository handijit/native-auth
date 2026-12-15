import typescript from "@rollup/plugin-typescript";
import { dts } from "rollup-plugin-dts";

// One entry. React Native is a peer: never bundled. The Codegen spec (src/) is bundled into the
// JS output and also shipped as source, because the app's Codegen reads it from the package.
const external = [/^react($|\/)/, /^react-native($|\/)/];
const input = "./lib/index.ts";

export default [
  {
    input,
    external,
    output: [
      { file: "./build/index.mjs", format: "es", sourcemap: true },
      {
        file: "./build/index.cjs",
        format: "cjs",
        exports: "named",
        interop: "auto",
        sourcemap: true,
      },
    ],
    plugins: [typescript({ tsconfig: "./tsconfig.json", noEmitOnError: true })],
  },
  {
    input,
    external,
    output: [
      { file: "./build/index.d.ts", format: "es" },
      { file: "./build/index.d.mts", format: "es" },
    ],
    plugins: [dts({ tsconfig: "./tsconfig.json" })],
  },
];
