import type {
  ChannelTab,
  CollectionInfo,
  CreateBatchRequest,
  CreateDownloadRequest,
  DownloadJob,
  JobEvent,
  MediaInfo,
} from "@vidyoza/shared";
import type { BinaryStatus } from "../../../main/engine/binaries";
import type { AppSettings, HistoryRecord } from "../../../main/store/storage";

export function fetchMediaInfo(url: string): Promise<MediaInfo> {
  return window.vidyoza.getMediaInfo(url);
}

export function fetchCollection(params: {
  url: string;
  tab?: ChannelTab | null;
  offset?: number;
  limit?: number;
}): Promise<CollectionInfo> {
  return window.vidyoza.getCollection(params);
}

export function createDownload(body: CreateDownloadRequest): Promise<DownloadJob> {
  return window.vidyoza.createDownload(body);
}

export function createBatch(body: CreateBatchRequest): Promise<DownloadJob[]> {
  return window.vidyoza.createBatch(body);
}

export function fetchJob(id: string): Promise<DownloadJob | null> {
  return window.vidyoza.getJob(id);
}

export function cancelJob(id: string): Promise<{ success: boolean }> {
  return window.vidyoza.cancelDownload(id);
}

export function subscribeJobEvents(
  jobId: string,
  onEvent: (event: JobEvent) => void,
): () => void {
  return window.vidyoza.subscribeJobEvents(jobId, onEvent);
}

export function getHistory(): Promise<HistoryRecord[]> {
  return window.vidyoza.getHistory();
}

export function removeHistory(id: string): Promise<{ success: boolean }> {
  return window.vidyoza.removeHistory(id);
}

export function clearHistory(): Promise<{ success: boolean }> {
  return window.vidyoza.clearHistory();
}

export function getSettings(): Promise<AppSettings> {
  return window.vidyoza.getSettings();
}

export function updateSettings(partial: Partial<AppSettings>): Promise<AppSettings> {
  return window.vidyoza.updateSettings(partial);
}

export function selectDirectory(): Promise<string | null> {
  return window.vidyoza.selectDirectory();
}

export function selectCookieFile(): Promise<string | null> {
  return window.vidyoza.selectCookieFile();
}

export function openPath(filePath: string): Promise<string> {
  return window.vidyoza.openPath(filePath);
}

export function showItemInFolder(filePath: string): Promise<void> {
  return window.vidyoza.showItemInFolder(filePath);
}

export function readClipboard(): Promise<string> {
  return window.vidyoza.readClipboard();
}

export function getBinaryStatus(): Promise<BinaryStatus> {
  return window.vidyoza.getBinaryStatus();
}

export function updateYtDlp(): Promise<string> {
  return window.vidyoza.updateYtDlp();
}

export function minimizeWindow(): Promise<void> {
  return window.vidyoza.minimize();
}

export function maximizeWindow(): Promise<void> {
  return window.vidyoza.maximize();
}

export function closeWindow(): Promise<void> {
  return window.vidyoza.close();
}
