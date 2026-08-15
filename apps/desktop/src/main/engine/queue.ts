import { randomUUID } from "crypto";
import type {
  CreateBatchRequest,
  CreateDownloadRequest,
  DownloadJob,
  JobEvent,
  JobStatus,
  MediaKind,
} from "@vidyoza/shared";
import { DownloaderService } from "./downloader";
import { StorageService } from "../store/storage";

export interface QueueItem {
  id: string;
  request: CreateDownloadRequest;
  job: DownloadJob;
  onEvent?: (event: JobEvent) => void;
}

export class QueueManager {
  private static instance: QueueManager;
  private queue: QueueItem[] = [];
  private activeCount = 0;
  private listeners = new Map<string, Array<(event: JobEvent) => void>>();

  public static getInstance(): QueueManager {
    if (!QueueManager.instance) {
      QueueManager.instance = new QueueManager();
    }
    return QueueManager.instance;
  }

  public subscribe(jobId: string, listener: (event: JobEvent) => void): () => void {
    const list = this.listeners.get(jobId) || [];
    list.push(listener);
    this.listeners.set(jobId, list);

    return () => {
      const current = this.listeners.get(jobId) || [];
      this.listeners.set(
        jobId,
        current.filter((l) => l !== listener),
      );
    };
  }

  private emit(jobId: string, event: JobEvent): void {
    const list = this.listeners.get(jobId) || [];
    for (const listener of list) {
      try {
        listener(event);
      } catch (err) {
        console.error("[Queue] Listener error:", err);
      }
    }
  }

  public async enqueue(request: CreateDownloadRequest): Promise<DownloadJob> {
    const id = randomUUID();
    const settings = StorageService.getInstance().getSettings();

    const job: DownloadJob = {
      id,
      platform: "youtube",
      url: request.url,
      kind: request.kind,
      status: "QUEUED",
      title: null,
      thumbnail: null,
      quality: request.quality || null,
      format: request.format || null,
      filename: null,
      fileUrl: null,
      fileSizeBytes: null,
      error: null,
      progress: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      completedAt: null,
      expiresAt: null,
    };

    const item: QueueItem = { id, request, job };
    this.queue.push(item);
    this.processNext();

    return job;
  }

  public async enqueueBatch(batch: CreateBatchRequest): Promise<DownloadJob[]> {
    const jobs: DownloadJob[] = [];
    for (const url of batch.urls) {
      const request: CreateDownloadRequest = {
        url,
        kind: batch.kind,
        quality: batch.quality,
        format: batch.format,
        embedThumbnail: batch.embedThumbnail,
      };
      const job = await this.enqueue(request);
      jobs.push(job);
    }
    return jobs;
  }

  public cancel(id: string): boolean {
    // Check if in waiting queue
    const queueIdx = this.queue.findIndex((q) => q.id === id);
    if (queueIdx !== -1) {
      const [item] = this.queue.splice(queueIdx, 1);
      item.job.status = "CANCELLED";
      this.emit(id, { type: "status", status: "CANCELLED" });
      return true;
    }

    // Check if actively downloading
    return DownloaderService.getInstance().cancelDownload(id);
  }

  public getJob(id: string): DownloadJob | null {
    const active = DownloaderService.getInstance().getActiveJob(id);
    if (active) return active.job;

    const queued = this.queue.find((q) => q.id === id);
    if (queued) return queued.job;

    const history = StorageService.getInstance()
      .getHistory()
      .find((h) => h.id === id);
    if (history) {
      return {
        id: history.id,
        platform: history.platform,
        url: history.url,
        kind: history.kind,
        status: history.status,
        title: history.title,
        thumbnail: history.thumbnail,
        quality: history.quality,
        format: history.format,
        filename: history.filename,
        fileUrl: history.filePath,
        fileSizeBytes: history.fileSizeBytes,
        error: history.error || null,
        progress: history.status === "COMPLETED" ? 100 : 0,
        createdAt: history.completedAt,
        updatedAt: history.completedAt,
        completedAt: history.completedAt,
        expiresAt: null,
      };
    }

    return null;
  }

  private async processNext(): Promise<void> {
    const settings = StorageService.getInstance().getSettings();
    const maxConcurrent = settings.maxConcurrent || 3;

    if (this.activeCount >= maxConcurrent || this.queue.length === 0) {
      return;
    }

    const nextItem = this.queue.shift();
    if (!nextItem) return;

    this.activeCount++;

    try {
      await DownloaderService.getInstance().startDownload(
        nextItem.id,
        nextItem.request,
        (event) => {
          this.emit(nextItem.id, event);
        },
      );
    } catch (err) {
      console.error(`[Queue] Job ${nextItem.id} failed:`, err);
    } finally {
      this.activeCount--;
      this.processNext();
    }
  }
}
