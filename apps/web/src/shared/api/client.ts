import type { ZodType } from "zod";

export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    readonly path: string,
  ) {
    super(`API request failed with status ${status}: ${path}`);
    this.name = "ApiRequestError";
  }
}

export function apiRequest(
  request: Request | undefined,
  path: string,
  init: RequestInit = {},
  serverOrigin?: string,
): Promise<Response> {
  const browser = request === undefined;
  const origin = browser ? globalThis.location?.origin : serverOrigin;
  if (origin === undefined) {
    throw new Error("API origin is unavailable");
  }
  const headers = new Headers(init.headers);
  headers.set("accept", "application/json");
  if (request !== undefined) {
    const cookie = request.headers.get("cookie");
    if (cookie !== null) {
      headers.set("cookie", cookie);
    }
  }
  return fetch(new URL(path, origin), {
    cache: "no-store",
    ...init,
    headers,
    redirect: "manual",
    ...(browser ? { credentials: "same-origin" as const } : {}),
  });
}

export async function apiData<T>(
  request: Request | undefined,
  path: string,
  schema: ZodType<T>,
  init: RequestInit = {},
  serverOrigin?: string,
): Promise<T> {
  const response = await apiRequest(request, path, init, serverOrigin);
  if (!response.ok) {
    throw new ApiRequestError(response.status, path);
  }
  return schema.parse(await response.json());
}

/** Returns a fresh server render of the page being viewed. */
export async function fetchCurrentPage(signal: AbortSignal): Promise<string> {
  const response = await fetch(globalThis.location.href, {
    cache: "no-store",
    redirect: "error",
    signal,
  });
  if (!response.ok) {
    throw new ApiRequestError(response.status, globalThis.location.pathname);
  }
  return response.text();
}

export interface ApiUploadTask<T> {
  promise: Promise<T>;
  cancel(): void;
}

export function apiUpload<T>(
  path: string,
  file: File,
  schema: ZodType<T>,
  onProgress?: (loaded: number, total: number) => void,
): ApiUploadTask<T> {
  const request = new XMLHttpRequest();
  const body = new FormData();
  body.append("file", file, file.name);
  const promise = new Promise<T>((resolve, reject) => {
    request.open("POST", new URL(path, globalThis.location.origin));
    request.setRequestHeader("accept", "application/json");
    request.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) {
        onProgress?.(event.loaded, event.total);
      }
    });
    request.addEventListener("load", () => {
      if (request.status < 200 || request.status >= 300) {
        reject(new ApiRequestError(request.status, path));
        return;
      }
      try {
        resolve(schema.parse(JSON.parse(request.responseText)));
      } catch (error) {
        reject(error);
      }
    });
    request.addEventListener("error", () => {
      reject(new Error(`Upload failed: ${path}`));
    });
    request.addEventListener("abort", () => {
      reject(new DOMException("Upload aborted", "AbortError"));
    });
    request.send(body);
  });
  return {
    promise,
    cancel: () => request.abort(),
  };
}
