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

/** Options of a request that sends JSON. */
export function jsonBody(method: string, body: unknown): RequestInit {
  return {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  };
}

/** @param origin address of the API, which a browser reaches on this site. */
export function apiRequest(
  path: string,
  init: RequestInit = {},
  origin = globalThis.location?.origin,
): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set("accept", "application/json");
  return fetch(new URL(path, origin), {
    cache: "no-store",
    ...init,
    headers,
    redirect: "manual",
  });
}

/** Returns the checked body of an answer. */
export async function readData<T>(
  response: Response,
  path: string,
  schema: ZodType<T>,
): Promise<T> {
  requireSuccess(response, path);
  return schema.parse(await response.json());
}

export function requireSuccess(response: Response, path: string): void {
  if (!response.ok) {
    throw new ApiRequestError(response.status, path);
  }
}

export async function apiData<T>(
  path: string,
  schema: ZodType<T>,
  init?: RequestInit,
): Promise<T> {
  return readData(await apiRequest(path, init), path, schema);
}

/** Returns a fresh server render of a page of this site. */
export async function fetchPage(
  url: string,
  signal: AbortSignal,
): Promise<string> {
  const response = await fetch(url, {
    cache: "no-store",
    redirect: "error",
    signal,
  });
  requireSuccess(response, url);
  return response.text();
}

interface ApiUploadTask<T> {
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
