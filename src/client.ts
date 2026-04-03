/**
 * Wistfare API client using fetch (no external dependencies).
 */

import type {
  FunctionInfo,
  FunctionMetrics,
  GpuTypeInfo,
  InvokeResult,
  TaskResult,
} from "./types.js";

const DEFAULT_BASE_URL = "https://api.wistfare.com";
const SDK_VERSION = "0.1.0";
const USER_AGENT = `wistfare-js/${SDK_VERSION}`;

export interface WistfareClientOptions {
  /** API base URL. Defaults to https://api.wistfare.com. */
  baseUrl?: string;
  /** Request timeout in milliseconds. Defaults to 30000. */
  timeout?: number;
}

export class WistfareClient {
  private baseUrl: string;
  private token: string;
  private timeout: number;

  constructor(token: string, options: WistfareClientOptions = {}) {
    if (!token) {
      throw new Error("API token is required");
    }
    this.token = token;
    this.baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
    this.timeout = options.timeout ?? 30_000;
  }

  // ── HTTP helpers ──────────────────────────────────────────────

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
  ): Promise<T> {
    const url = `${this.baseUrl}${path}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeout);

    try {
      const headers: Record<string, string> = {
        Authorization: `Bearer ${this.token}`,
        "User-Agent": USER_AGENT,
        Accept: "application/json",
      };

      const init: RequestInit = {
        method,
        headers,
        signal: controller.signal,
      };

      if (body !== undefined) {
        headers["Content-Type"] = "application/json";
        init.body = JSON.stringify(body);
      }

      const res = await fetch(url, init);

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new WistfareApiError(res.status, res.statusText, text, path);
      }

      if (res.status === 204) {
        return undefined as T;
      }

      return (await res.json()) as T;
    } finally {
      clearTimeout(timer);
    }
  }

  // ── Functions ─────────────────────────────────────────────────

  /** Create a new function. */
  async createFunction(config: {
    name: string;
    invokeType: string;
    resources?: Record<string, unknown>;
    scaling?: Record<string, unknown>;
    image?: Record<string, unknown>;
    timeout?: number;
    cron?: string;
  }): Promise<FunctionInfo> {
    return this.request<FunctionInfo>("POST", "/v1/functions", config);
  }

  /** List all functions. */
  async listFunctions(): Promise<FunctionInfo[]> {
    return this.request<FunctionInfo[]>("GET", "/v1/functions");
  }

  /** Get a function by ID. */
  async getFunction(functionId: string): Promise<FunctionInfo> {
    return this.request<FunctionInfo>("GET", `/v1/functions/${functionId}`);
  }

  /** Delete a function by ID. */
  async deleteFunction(functionId: string): Promise<void> {
    return this.request<void>("DELETE", `/v1/functions/${functionId}`);
  }

  // ── Deployment ────────────────────────────────────────────────

  /** Deploy a function revision. */
  async deploy(
    functionId: string,
    payload: { image?: Record<string, unknown>; config?: Record<string, unknown> },
  ): Promise<{ deploymentId: string; status: string }> {
    return this.request("POST", `/v1/functions/${functionId}/deploy`, payload);
  }

  // ── Invocation ────────────────────────────────────────────────

  /** Invoke a function synchronously. */
  async invoke(functionId: string, input: unknown = {}): Promise<InvokeResult> {
    return this.request<InvokeResult>(
      "POST",
      `/v1/functions/${functionId}/invoke`,
      { input },
    );
  }

  /** Enqueue an async task. */
  async enqueue(functionId: string, input: unknown = {}): Promise<TaskResult> {
    return this.request<TaskResult>(
      "POST",
      `/v1/functions/${functionId}/enqueue`,
      { input },
    );
  }

  /** Get a task by ID. */
  async getTask(functionId: string, taskId: string): Promise<TaskResult> {
    return this.request<TaskResult>(
      "GET",
      `/v1/functions/${functionId}/tasks/${taskId}`,
    );
  }

  // ── Metrics & Scaling ─────────────────────────────────────────

  /** Get function metrics. */
  async getMetrics(functionId: string): Promise<FunctionMetrics> {
    return this.request<FunctionMetrics>(
      "GET",
      `/v1/functions/${functionId}/metrics`,
    );
  }

  /** Manually scale a function. */
  async scale(
    functionId: string,
    instances: number,
  ): Promise<{ currentInstances: number }> {
    return this.request("POST", `/v1/functions/${functionId}/scale`, {
      instances,
    });
  }

  // ── GPU Types ─────────────────────────────────────────────────

  /** List available GPU types. */
  async gpuTypes(): Promise<GpuTypeInfo[]> {
    return this.request<GpuTypeInfo[]>("GET", "/v1/gpu-types");
  }
}

/** Error from the Wistfare API. */
export class WistfareApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly statusText: string,
    public readonly body: string,
    public readonly path: string,
  ) {
    super(`Wistfare API error ${status} ${statusText} on ${path}: ${body}`);
    this.name = "WistfareApiError";
  }
}
