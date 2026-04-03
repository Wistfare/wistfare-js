/**
 * Wistfare SDK type definitions.
 */

/** Resource specification for a function. */
export interface ResourceSpec {
  /** Number of CPU cores. */
  cpu?: number;
  /** Memory allocation, e.g. "512Mi", "2Gi". */
  memory?: string;
  /** GPU type identifier, e.g. "a100-40gb", "l4". */
  gpu?: string;
  /** Number of GPUs to allocate. */
  gpuCount?: number;
}

/** Scaling specification for a function. */
export interface ScalingSpec {
  /** Minimum number of warm instances. */
  minInstances?: number;
  /** Maximum number of instances. */
  maxInstances?: number;
  /** Seconds to keep an idle instance warm before scaling down. */
  keepWarm?: number;
  /** Number of concurrent requests per instance. */
  concurrency?: number;
}

/** Image configuration for building the container. */
export interface ImageConfig {
  /** Python version to use (Python-based functions). */
  pythonVersion?: string;
  /** Python packages to install. */
  pythonPackages?: string[];
  /** System-level packages to install. */
  systemPackages?: string[];
  /** CUDA version for GPU support. */
  cudaVersion?: string | null;
  /** Base Docker image to use. */
  baseImage?: string | null;
  /** Raw Dockerfile content (overrides other image settings). */
  dockerfile?: string | null;
  /** Additional shell commands to run during image build. */
  commands?: string[];
  /** Node.js version (for JS/TS functions). */
  nodeVersion?: string;
  /** npm packages to install. */
  npmPackages?: string[];
}

/** Full configuration for a serverless function. */
export interface FunctionConfig {
  /** Function name. */
  name?: string;
  /** Invocation type. */
  invokeType: "endpoint" | "function" | "task_queue" | "schedule";
  /** Resource specification. */
  resources?: ResourceSpec;
  /** Scaling specification. */
  scaling?: ScalingSpec;
  /** Container image configuration. */
  image?: ImageConfig;
  /** Function timeout in seconds. */
  timeout?: number;
  /** Cron expression for scheduled functions. */
  cron?: string;
}

/** Execution context passed to function handlers. */
export interface Context {
  /** Result from the onStart hook (e.g. a loaded model). */
  onStartResult: unknown;
  /** Unique function identifier. */
  functionId: string;
  /** Unique invocation identifier. */
  invocationId: string;
  /** Container running this invocation. */
  containerId: string;
  /** Function timeout in seconds. */
  timeout: number;
  /** Environment variables available to the function. */
  env: Record<string, string>;
}

/** Handler function signature. */
export type Handler = (context: Context, ...args: unknown[]) => unknown | Promise<unknown>;

/** On-start hook function signature. */
export type OnStartHook = () => unknown | Promise<unknown>;

/** Definition object returned by builder functions. */
export interface FunctionDefinition {
  /** The handler function. */
  handler: Handler;
  /** Optional on-start hook that runs once per container boot. */
  onStart: OnStartHook | null;
  /** Function configuration. */
  config: FunctionConfig;
  /** Register an on-start hook. Returns the definition for chaining. */
  setOnStart(fn: OnStartHook): FunctionDefinition;
}

/** Result of a synchronous function invocation. */
export interface InvokeResult {
  /** The return value from the function. */
  result: unknown;
  /** Invocation duration in milliseconds. */
  durationMs: number;
  /** Unique invocation ID. */
  invocationId: string;
}

/** Result of an async task submission. */
export interface TaskResult {
  /** Unique task ID. */
  taskId: string;
  /** Task status. */
  status: "pending" | "running" | "completed" | "failed";
  /** Task result (available when completed). */
  result?: unknown;
  /** Error message (available when failed). */
  error?: string;
  /** When the task was created. */
  createdAt: string;
  /** When the task completed or failed. */
  completedAt?: string;
}

/** Function metrics. */
export interface FunctionMetrics {
  /** Function ID. */
  functionId: string;
  /** Total invocations in the period. */
  totalInvocations: number;
  /** Average duration in milliseconds. */
  avgDurationMs: number;
  /** P99 duration in milliseconds. */
  p99DurationMs: number;
  /** Number of errors in the period. */
  errorCount: number;
  /** Current number of active instances. */
  activeInstances: number;
}

/** Function summary returned by list/get operations. */
export interface FunctionInfo {
  /** Function ID. */
  id: string;
  /** Function name. */
  name: string;
  /** Invocation type. */
  invokeType: string;
  /** Current status. */
  status: string;
  /** GPU type if applicable. */
  gpuType?: string;
  /** When the function was created. */
  createdAt: string;
  /** When the function was last updated. */
  updatedAt: string;
}

/** Available GPU type info. */
export interface GpuTypeInfo {
  /** GPU type identifier. */
  id: string;
  /** Display name. */
  name: string;
  /** VRAM in GB. */
  vramGb: number;
  /** Price per hour in cents. */
  pricePerHourCents: number;
  /** Whether currently available. */
  available: boolean;
}
