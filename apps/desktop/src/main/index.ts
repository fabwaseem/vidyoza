import { app, BrowserWindow, shell, protocol } from "electron";
import * as fs from "fs";
import * as path from "path";
import { BinariesService } from "./engine/binaries";
import { registerIpcHandlers } from "./ipc/handlers";
import { StorageService } from "./store/storage";

let mainWindow: BrowserWindow | null = null;

// Isolated userData path in development to avoid lock conflicts
if (process.env.NODE_ENV === "development") {
  try {
    app.setPath("userData", path.join(app.getPath("appData"), "vidyoza-desktop-dev"));
  } catch {
    // ignore
  }
}

// Register custom protocol for local media streaming with byte-range and seeking support
protocol.registerSchemesAsPrivileged([
  {
    scheme: "vidyoza-media",
    privileges: {
      standard: true,
      secure: true,
      bypassCSP: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
]);

const isSingleInstance = app.requestSingleInstanceLock();
if (!isSingleInstance) {
  app.quit();
}

async function createWindow(): Promise<BrowserWindow> {
  const iconPath =
    process.platform === "win32"
      ? path.resolve(__dirname, "../../resources/icon.ico")
      : path.resolve(__dirname, "../../resources/icon.png");

  mainWindow = new BrowserWindow({
    width: 1240,
    height: 840,
    minWidth: 980,
    minHeight: 660,
    frame: false,
    titleBarStyle: "hidden",
    title: "Vidyoza",
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    backgroundColor: "#0f1117",
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "../preload/index.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webSecurity: false, // Allows local file playback
    },
  });

  // Ready to show
  mainWindow.once("ready-to-show", () => {
    mainWindow?.show();
  });

  // Register IPC
  registerIpcHandlers(mainWindow);

  // Initialize Binaries & Storage
  StorageService.getInstance();
  BinariesService.getInstance().initialize().catch((err) => {
    console.error("[Main] Failed to initialize binaries:", err);
  });

  // Load URL or dist file with retry resilience
  const devServerUrl = process.env.VITE_DEV_SERVER_URL;
  if (devServerUrl) {
    let retries = 15;
    while (retries > 0) {
      try {
        await mainWindow.loadURL(devServerUrl);
        break;
      } catch {
        retries--;
        if (retries === 0) {
          console.error("[Main] Failed to connect to dev server URL:", devServerUrl);
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
    }
  } else {
    await mainWindow.loadFile(path.join(__dirname, "../renderer/index.html"));
  }

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url);
    return { action: "deny" };
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  return mainWindow;
}

app.on("second-instance", () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

app.whenReady().then(async () => {
  // Handle local media streaming with full seek and range request support
  protocol.handle("vidyoza-media", async (request) => {
    try {
      const urlObj = new URL(request.url);
      let rawPath = urlObj.searchParams.get("path") || decodeURIComponent(urlObj.pathname);
      if (rawPath.startsWith("/")) {
        // Remove leading slash on Windows (e.g. /C:/Users -> C:/Users)
        if (/^\/[a-zA-Z]:/.test(rawPath)) {
          rawPath = rawPath.slice(1);
        }
      }

      if (!rawPath || !fs.existsSync(rawPath)) {
        return new Response("File not found", { status: 404 });
      }

      const stat = fs.statSync(rawPath);
      const fileSize = stat.size;
      const rangeHeader = request.headers.get("range");

      const ext = path.extname(rawPath).toLowerCase();
      const mimeTypes: Record<string, string> = {
        ".mp4": "video/mp4",
        ".mkv": "video/mp4",
        ".webm": "video/webm",
        ".mov": "video/quicktime",
        ".avi": "video/x-msvideo",
        ".mp3": "audio/mpeg",
        ".m4a": "audio/mp4",
        ".wav": "audio/wav",
        ".flac": "audio/flac",
        ".ogg": "audio/ogg",
        ".opus": "audio/opus",
        ".aac": "audio/aac",
      };
      const contentType = mimeTypes[ext] || "video/mp4";

      if (rangeHeader) {
        // e.g. bytes=0-1048576 or bytes=1048576-
        const parts = rangeHeader.replace(/bytes=/, "").split("-");
        const start = parseInt(parts[0], 10) || 0;
        const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
        const chunksize = end - start + 1;

        const nodeStream = fs.createReadStream(rawPath, { start, end });
        const webStream = new ReadableStream({
          start(controller) {
            nodeStream.on("data", (chunk) => controller.enqueue(chunk));
            nodeStream.on("end", () => controller.close());
            nodeStream.on("error", (err) => controller.error(err));
          },
          cancel() {
            nodeStream.destroy();
          },
        });

        return new Response(webStream, {
          status: 206,
          statusText: "Partial Content",
          headers: {
            "Content-Range": `bytes ${start}-${end}/${fileSize}`,
            "Accept-Ranges": "bytes",
            "Content-Length": String(chunksize),
            "Content-Type": contentType,
          },
        });
      } else {
        const nodeStream = fs.createReadStream(rawPath);
        const webStream = new ReadableStream({
          start(controller) {
            nodeStream.on("data", (chunk) => controller.enqueue(chunk));
            nodeStream.on("end", () => controller.close());
            nodeStream.on("error", (err) => controller.error(err));
          },
          cancel() {
            nodeStream.destroy();
          },
        });

        return new Response(webStream, {
          status: 200,
          headers: {
            "Content-Length": String(fileSize),
            "Accept-Ranges": "bytes",
            "Content-Type": contentType,
          },
        });
      }
    } catch (err) {
      console.error("[Main] vidyoza-media protocol error:", err);
      return new Response("Media streaming error", { status: 500 });
    }
  });

  await createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
