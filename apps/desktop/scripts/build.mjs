import * as esbuild from "esbuild";
import { build as buildVite } from "vite";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

async function build() {
  console.log("[Build] Building renderer with Vite...");
  await buildVite({
    configFile: path.resolve(rootDir, "vite.config.ts"),
    mode: "production",
  });

  console.log("[Build] Bundling main and preload with esbuild...");
  await esbuild.build({
    entryPoints: {
      "main/index": path.resolve(rootDir, "src/main/index.ts"),
      "preload/index": path.resolve(rootDir, "src/preload/index.ts"),
    },
    outdir: path.resolve(rootDir, "dist"),
    bundle: true,
    platform: "node",
    target: "node20",
    sourcemap: false,
    minify: true,
    external: ["electron", "follow-redirects", "extract-zip"],
  });

  console.log("[Build] Desktop build completed successfully!");
}

build().catch((err) => {
  console.error("[Build] Failed to build desktop app:", err);
  process.exit(1);
});
