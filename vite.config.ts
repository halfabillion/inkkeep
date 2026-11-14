import { defineConfig } from "vitest/config";

// `vite build --mode extension` emits a Chrome MV3 side-panel extension in
// dist-extension/ (relative asset paths, manifest + background worker copied
// from extension/public). The default build is the plain web app in dist/.
export default defineConfig(({ mode }) => {
  const ext = mode === "extension";
  return {
    root: ".",
    base: ext ? "./" : "/",
    publicDir: ext ? "extension/public" : "public",
    build: {
      outDir: ext ? "dist-extension" : "dist",
      sourcemap: !ext,
      emptyOutDir: true,
    },
    test: {
      environment: "node",
      include: ["tests/**/*.test.ts"],
    },
  };
});
