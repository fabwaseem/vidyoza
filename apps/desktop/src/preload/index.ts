import { contextBridge, ipcRenderer } from "electron";
import type {
  ChannelTab,
  CollectionInfo,
  CreateBatchRequest,
  CreateDownloadRequest,
  DownloadJob,
  JobEvent,
  MediaInfo,
} from "@vidyoza/shared";
import type { BinaryStatus } from "../main/engine/binaries";
import type { AppSettings, HistoryRecord } from "../main/store/storage";

export interface VidyozaDesktopAPI {
  // Window
  minimize: () => Promise<void>;
  maximize: () => Promise<void>;
  close: () => Promise<void>;
  isMaximized: () => Promise<boolean>;

  // Binaries
  getBinaryStatus: () => Promise<BinaryStatus>;
  updateYtDlp: () => Promise<string>;

  // Media
  getMediaInfo: (url: string) => Promise<MediaInfo>;
  getCollection: (params: {
    url: string;
    tab?: ChannelTab | null;
    offset?: number;
    limit?: number;
  }) => Promise<CollectionInfo>;

  // Downloads
  createDownload: (request: CreateDownloadRequest) => Promise<DownloadJob>;
  createBatch: (batch: CreateBatchRequest) => Promise<DownloadJob[]>;
  cancelDownload: (id: string) => Promise<{ success: boolean }>;
  getJob: (id: string) => Promise<DownloadJob | null>;
  getActiveJobs: () => Promise<DownloadJob[]>;
  subscribeJobEvents: (
    jobId: string,
    onEvent: (event: JobEvent) => void,
  ) => () => void;

  // History
  getHistory: () => Promise<HistoryRecord[]>;
  removeHistory: (id: string) => Promise<{ success: boolean }>;
  clearHistory: () => Promise<{ success: boolean }>;

  // Settings
  getSettings: () => Promise<AppSettings>;
  updateSettings: (partial: Partial<AppSettings>) => Promise<AppSettings>;

  // System & Shell
  selectDirectory: () => Promise<string | null>;
  selectCookieFile: () => Promise<string | null>;
  openPath: (filePath: string) => Promise<string>;
  showItemInFolder: (filePath: string) => Promise<void>;
  openExternal: (url: string) => Promise<void>;
  readClipboard: () => Promise<string>;
}

const api: VidyozaDesktopAPI = {
  minimize: () => ipcRenderer.invoke("window:minimize"),
  maximize: () => ipcRenderer.invoke("window:maximize"),
  close: () => ipcRenderer.invoke("window:close"),
  isMaximized: () => ipcRenderer.invoke("window:isMaximized"),

  getBinaryStatus: () => ipcRenderer.invoke("binaries:getStatus"),
  updateYtDlp: () => ipcRenderer.invoke("binaries:update"),

  getMediaInfo: (url: string) => ipcRenderer.invoke("media:getInfo", url),
  getCollection: (params) => ipcRenderer.invoke("media:getCollection", params),

  createDownload: (request) => ipcRenderer.invoke("download:create", request),
  createBatch: (batch) => ipcRenderer.invoke("download:batch", batch),
  cancelDownload: (id) => ipcRenderer.invoke("download:cancel", id),
  getJob: (id) => ipcRenderer.invoke("download:getJob", id),
  getActiveJobs: () => ipcRenderer.invoke("download:getActiveJobs"),

  subscribeJobEvents: (jobId: string, onEvent: (event: JobEvent) => void) => {
    const channel = `download:event:${jobId}`;
    const listener = (_: unknown, event: JobEvent) => {
      onEvent(event);
    };
    ipcRenderer.on(channel, listener);

    return () => {
      ipcRenderer.removeListener(channel, listener);
    };
  },

  getHistory: () => ipcRenderer.invoke("history:get"),
  removeHistory: (id) => ipcRenderer.invoke("history:remove", id),
  clearHistory: () => ipcRenderer.invoke("history:clear"),

  getSettings: () => ipcRenderer.invoke("settings:get"),
  updateSettings: (partial) => ipcRenderer.invoke("settings:update", partial),

  selectDirectory: () => ipcRenderer.invoke("dialog:selectDirectory"),
  selectCookieFile: () => ipcRenderer.invoke("dialog:selectCookieFile"),
  openPath: (filePath) => ipcRenderer.invoke("shell:openPath", filePath),
  showItemInFolder: (filePath) => ipcRenderer.invoke("shell:showItemInFolder", filePath),
  openExternal: (url) => ipcRenderer.invoke("shell:openExternal", url),
  readClipboard: () => ipcRenderer.invoke("clipboard:readText"),
};

contextBridge.exposeInMainWorld("vidyoza", api);
