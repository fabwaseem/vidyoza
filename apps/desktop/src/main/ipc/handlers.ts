import { BrowserWindow, dialog, ipcMain, shell, clipboard } from "electron";
import type {
  ChannelTab,
  CreateBatchRequest,
  CreateDownloadRequest,
} from "@vidyoza/shared";
import { BinariesService } from "../engine/binaries";
import { DownloaderService } from "../engine/downloader";
import { ExtractorService } from "../engine/extractor";
import { QueueManager } from "../engine/queue";
import { AppSettings, StorageService } from "../store/storage";

export function registerIpcHandlers(mainWindow: BrowserWindow): void {
  // --- Window Controls ---
  ipcMain.handle("window:minimize", () => {
    mainWindow.minimize();
  });

  ipcMain.handle("window:maximize", () => {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  });

  ipcMain.handle("window:close", () => {
    mainWindow.close();
  });

  ipcMain.handle("window:isMaximized", () => {
    return mainWindow.isMaximized();
  });

  // --- Binaries ---
  ipcMain.handle("binaries:getStatus", async () => {
    return BinariesService.getInstance().initialize();
  });

  ipcMain.handle("binaries:update", async () => {
    return BinariesService.getInstance().updateYtDlp();
  });

  // --- Media Extraction ---
  ipcMain.handle("media:getInfo", async (_, url: string) => {
    return ExtractorService.getInstance().getMediaInfo(url);
  });

  ipcMain.handle(
    "media:getCollection",
    async (
      _,
      params: { url: string; tab?: ChannelTab | null; offset?: number; limit?: number },
    ) => {
      return ExtractorService.getInstance().getCollection(params);
    },
  );

  // --- Downloads ---
  ipcMain.handle("download:create", async (_, request: CreateDownloadRequest) => {
    const job = await QueueManager.getInstance().enqueue(request);

    // Subscribe to forward events to renderer window
    QueueManager.getInstance().subscribe(job.id, (event) => {
      if (!mainWindow.isDestroyed()) {
        mainWindow.webContents.send(`download:event:${job.id}`, event);
      }
    });

    return job;
  });

  ipcMain.handle("download:batch", async (_, batch: CreateBatchRequest) => {
    const jobs = await QueueManager.getInstance().enqueueBatch(batch);

    for (const job of jobs) {
      QueueManager.getInstance().subscribe(job.id, (event) => {
        if (!mainWindow.isDestroyed()) {
          mainWindow.webContents.send(`download:event:${job.id}`, event);
        }
      });
    }

    return jobs;
  });

  ipcMain.handle("download:cancel", async (_, id: string) => {
    const cancelled = QueueManager.getInstance().cancel(id);
    return { success: cancelled };
  });

  ipcMain.handle("download:getJob", async (_, id: string) => {
    return QueueManager.getInstance().getJob(id);
  });

  ipcMain.handle("download:getActiveJobs", async () => {
    return DownloaderService.getInstance().getAllActiveJobs();
  });

  // --- Storage & History ---
  ipcMain.handle("history:get", async () => {
    return StorageService.getInstance().getHistory();
  });

  ipcMain.handle("history:remove", async (_, id: string) => {
    StorageService.getInstance().removeHistory(id);
    return { success: true };
  });

  ipcMain.handle("history:clear", async () => {
    StorageService.getInstance().clearHistory();
    return { success: true };
  });

  // --- Settings ---
  ipcMain.handle("settings:get", async () => {
    return StorageService.getInstance().getSettings();
  });

  ipcMain.handle("settings:update", async (_, partial: Partial<AppSettings>) => {
    return StorageService.getInstance().updateSettings(partial);
  });

  // --- Native OS Dialogs & Actions ---
  ipcMain.handle("dialog:selectDirectory", async () => {
    const res = await dialog.showOpenDialog(mainWindow, {
      properties: ["openDirectory", "createDirectory"],
      title: "Select Download Directory",
    });
    if (!res.canceled && res.filePaths.length > 0) {
      return res.filePaths[0];
    }
    return null;
  });

  ipcMain.handle("dialog:selectCookieFile", async () => {
    const res = await dialog.showOpenDialog(mainWindow, {
      properties: ["openFile"],
      filters: [{ name: "Cookie Jar (cookies.txt)", extensions: ["txt"] }],
      title: "Select cookies.txt file",
    });
    if (!res.canceled && res.filePaths.length > 0) {
      return res.filePaths[0];
    }
    return null;
  });

  ipcMain.handle("shell:openPath", async (_, filePath: string) => {
    return shell.openPath(filePath);
  });

  ipcMain.handle("shell:showItemInFolder", async (_, filePath: string) => {
    shell.showItemInFolder(filePath);
  });

  ipcMain.handle("shell:openExternal", async (_, url: string) => {
    shell.openExternal(url);
  });

  ipcMain.handle("clipboard:readText", async () => {
    return clipboard.readText();
  });
}
