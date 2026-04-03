/**
 * Builder functions for defining serverless GPU functions.
 */

import type {
  FunctionConfig,
  FunctionDefinition,
  Handler,
  OnStartHook,
  ResourceSpec,
  ScalingSpec,
} from "./types.js";
import type { Image } from "./image.js";

/** Options shared by all builder functions. */
export interface BuilderOptions {
  /** Function name. Defaults to the handler function name. */
  name?: string;
  /** Number of CPU cores. */
  cpu?: number;
  /** Memory allocation, e.g. "512Mi", "2Gi". */
  memory?: string;
  /** GPU type identifier. */
  gpu?: string;
  /** Number of GPUs. */
  gpuCount?: number;
  /** Container image configuration. */
  image?: Image;
  /** Seconds to keep idle instances warm. */
  keepWarm?: number;
  /** Maximum number of instances. */
  maxInstances?: number;
  /** Minimum number of warm instances. */
  minInstances?: number;
  /** Function timeout in seconds. */
  timeout?: number;
  /** Concurrent requests per instance. */
  concurrency?: number;
}

/** Additional options for schedule(). */
export interface ScheduleOptions extends BuilderOptions {
  /** Cron expression for the schedule. */
  cron?: string;
}

function buildConfig(
  invokeType: FunctionConfig["invokeType"],
  handler: Handler,
  options: BuilderOptions & { cron?: string },
): FunctionConfig {
  const resources: ResourceSpec = {
    cpu: options.cpu ?? 1,
    memory: options.memory ?? "512Mi",
    gpu: options.gpu ?? "",
    gpuCount: options.gpu ? (options.gpuCount ?? 1) : (options.gpuCount ?? 0),
  };

  const scaling: ScalingSpec = {
    minInstances: options.minInstances ?? 0,
    maxInstances: options.maxInstances ?? 10,
    keepWarm: options.keepWarm,
    concurrency: options.concurrency ?? 1,
  };

  return {
    name: options.name ?? handler.name || "anonymous",
    invokeType,
    resources,
    scaling,
    image: options.image?.toDict(),
    timeout: options.timeout ?? 300,
    cron: options.cron,
  };
}

function createDefinition(
  handler: Handler,
  config: FunctionConfig,
): FunctionDefinition {
  const def: FunctionDefinition = {
    handler,
    onStart: null,
    config,
    setOnStart(fn: OnStartHook): FunctionDefinition {
      def.onStart = fn;
      return def;
    },
  };
  return def;
}

/**
 * Define an HTTP endpoint function with auto-scaling.
 *
 * @example
 * ```ts
 * const predict = endpoint((ctx, input) => model.predict(input), {
 *   gpu: "a100-40gb",
 *   keepWarm: 180,
 * });
 * predict.setOnStart(async () => loadModel());
 * ```
 */
export function endpoint(handler: Handler, options: BuilderOptions = {}): FunctionDefinition {
  const opts = { keepWarm: 180, ...options };
  const config = buildConfig("endpoint", handler, opts);
  return createDefinition(handler, config);
}

/**
 * Define a direct invocation function.
 *
 * @example
 * ```ts
 * const transform = func((ctx, data) => process(data), {
 *   memory: "2Gi",
 * });
 * ```
 */
export function func(handler: Handler, options: BuilderOptions = {}): FunctionDefinition {
  const config = buildConfig("function", handler, options);
  return createDefinition(handler, config);
}

/**
 * Define an async task queue function.
 *
 * @example
 * ```ts
 * const processVideo = taskQueue((ctx, video) => transcode(video), {
 *   gpu: "l4",
 *   timeout: 3600,
 * });
 * ```
 */
export function taskQueue(handler: Handler, options: BuilderOptions = {}): FunctionDefinition {
  const opts = { keepWarm: 10, ...options };
  const config = buildConfig("task_queue", handler, opts);
  return createDefinition(handler, config);
}

/**
 * Define a cron-scheduled function.
 *
 * @example
 * ```ts
 * const cleanup = schedule((ctx) => cleanOldFiles(), {
 *   cron: "0 2 * * *",
 *   timeout: 600,
 * });
 * ```
 */
export function schedule(handler: Handler, options: ScheduleOptions = {}): FunctionDefinition {
  const config = buildConfig("schedule", handler, options);
  return createDefinition(handler, config);
}
