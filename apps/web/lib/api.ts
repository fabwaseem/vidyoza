import type {
  ApiError,
  ChannelTab,
  CollectionInfo,
  CreateBatchRequest,
  CreateDownloadRequest,
  DownloadJob,
  JobEvent,
  MediaInfo,
} from "@vidyoza/shared";

const BASE = "/api/v2";

export class ApiRequestError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiRequestError";
  }

  /** True when the error is the guest duration cap that signing in lifts. */
  get requiresAuth(): boolean {
    return (
      this.code === "DURATION_LIMIT_EXCEEDED" &&
      typeof this.details === "object" &&
      this.details !== null &&
      (this.details as { requiresAuth?: boolean }).requiresAuth === true
    );
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BASE}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...init?.headers },
    });
  } catch {
    throw new ApiRequestError("Cannot reach the server. Is the API running?", 0);
  }

  if (!response.ok) {
    let payload: Partial<ApiError> = {};
    try {
      payload = (await response.json()) as Partial<ApiError>;
    } catch {
      // non-JSON error body
    }
    throw new ApiRequestError(
      payload.message ?? `Request failed with status ${response.status}`,
      response.status,
      payload.code,
      payload.details,
    );
  }

  return (await response.json()) as T;
}

export function fetchMediaInfo(url: string): Promise<MediaInfo> {
  return request<MediaInfo>(`/media/info?url=${encodeURIComponent(url)}`);
}

export function createDownload(body: CreateDownloadRequest): Promise<DownloadJob> {
  return request<DownloadJob>("/downloads", { method: "POST", body: JSON.stringify(body) });
}

export function fetchJob(id: string): Promise<DownloadJob> {
  return request<DownloadJob>(`/downloads/${id}`);
}

export function fetchCollection(params: {
  url: string;
  tab?: ChannelTab | null;
  offset?: number;
  limit?: number;
}): Promise<CollectionInfo> {
  const query = new URLSearchParams({ url: params.url });
  if (params.tab) query.set("tab", params.tab);
  if (params.offset) query.set("offset", String(params.offset));
  if (params.limit) query.set("limit", String(params.limit));
  return request<CollectionInfo>(`/media/collection?${query}`);
}

/** Queues one job per URL. Returns the jobs in request order. */
export function createBatch(body: CreateBatchRequest): Promise<DownloadJob[]> {
  return request<DownloadJob[]>("/downloads/batch", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/**
 * Bulk status read for a set of jobs.
 *
 * Collections poll this rather than opening an SSE stream per row: browsers
 * allow only a handful of concurrent connections per host, so a 40-video
 * batch would starve itself on event streams alone.
 */
export function fetchJobs(ids: string[]): Promise<DownloadJob[]> {
  if (ids.length === 0) return Promise.resolve([]);
  return request<DownloadJob[]>(`/downloads?ids=${encodeURIComponent(ids.join(","))}`);
}

export function cancelJob(id: string): Promise<DownloadJob> {
  return request<DownloadJob>(`/downloads/${id}`, { method: "DELETE" });
}

export function fileUrl(job: DownloadJob): string | null {
  return job.fileUrl ? `/api${job.fileUrl}` : null;
}

/**
 * Subscribes to job events over SSE. Returns an unsubscribe function.
 * `onEvent` receives parsed JobEvent frames; `onError` fires on stream failure.
 */
export function subscribeJobEvents(
  jobId: string,
  onEvent: (event: JobEvent) => void,
  onError?: (message: string) => void,
): () => void {
  const source = new EventSource(`${BASE}/downloads/${jobId}/events`);

  source.onmessage = (message) => {
    try {
      const event = JSON.parse(message.data) as JobEvent;
      onEvent(event);
      if (event.type === "complete" || event.type === "error") {
        source.close();
      }
    } catch {
      // ignore malformed frames
    }
  };

  source.onerror = () => {
    // EventSource retries automatically; only surface when closed for good.
    if (source.readyState === EventSource.CLOSED) {
      onError?.("Live progress connection lost.");
    }
  };

  return () => source.close();
}
