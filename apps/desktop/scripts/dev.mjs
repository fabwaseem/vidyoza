import { createServer } from "vite";
import { spawn, execSync } from "child_process";
import * as esbuild from "esbuild";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

async function start() {
  // 1. Start Vite dev server for renderer
  const viteServer = await createServer({
    configFile: path.resolve(rootDir, "vite.config.ts"),
    mode: "development",
  });
  await viteServer.listen();
  const address = viteServer.httpServer?.address();
  const port = typeof address === "object" && address ? address.port : 5173;
  const devUrl = `http://localhost:${port}`;
  console.log(`[Vite] Renderer running at ${devUrl}`);

  let electronProcess = null;

  function killPreviousElectron() {
    if (process.platform === "win32") {
      try {
        execSync("taskkill /F /IM electron.exe /T", { stdio: "ignore" });
      } catch {
        // ignore if none running
      }
    }
  }

  function spawnElectron() {
    if (electronProcess) {
      try {
        electronProcess.kill();
      } catch {
        // ignore
      }
      electronProcess = null;
    }

    const electronPath = process.platform === "win32" ? "electron.cmd" : "electron";
    electronProcess = spawn(electronPath, [rootDir], {
      stdio: "inherit",
      env: {
        ...process.env,
        VITE_DEV_SERVER_URL: devUrl,
        NODE_ENV: "development",
      },
      shell: true,
    });

    electronProcess.on("close", () => {
      process.exit(0);
    });
  }

  // 2. Build and watch main & preload processes
  const mainContext = await esbuild.context({
    entryPoints: [
      path.resolve(rootDir, "src/main/index.ts"),
      path.resolve(rootDir, "src/preload/index.ts"),
    ],
    outdir: path.resolve(rootDir, "dist"),
    bundle: true,
    platform: "node",
    target: "node20",
    sourcemap: "inline",
    external: ["electron", "follow-redirects", "extract-zip"],
    plugins: [
      {
        name: "electron-rebuild",
        setup(build) {
          let initial = true;
          build.onEnd((result) => {
            if (result.errors.length === 0) {
              console.log("[esbuild] Main & Preload built successfully");
              if (initial) {
                initial = false;
                setTimeout(spawnElectron, 300);
              } else {
                spawnElectron();
              }
            }
          });
        },
      },
    ],
  });

  await mainContext.watch();
}

start().catch((err) => {
  console.error("Failed to start desktop dev environment:", err);
  process.exit(1);
});
