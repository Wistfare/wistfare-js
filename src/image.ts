/**
 * Container image builder configuration.
 */

import type { ImageConfig } from "./types.js";

/**
 * Defines the container image for a function.
 *
 * @example
 * ```ts
 * const image = new Image({ nodeVersion: "20", npmPackages: ["sharp"] });
 * const gpuImage = new Image({ cudaVersion: "12.4", systemPackages: ["libgl1"] });
 * ```
 */
export class Image {
  pythonVersion: string;
  pythonPackages: string[];
  systemPackages: string[];
  cudaVersion: string | null;
  baseImage: string | null;
  dockerfile: string | null;
  commands: string[];
  nodeVersion: string;
  npmPackages: string[];

  constructor(config: Partial<ImageConfig> = {}) {
    this.pythonVersion = config.pythonVersion ?? "3.11";
    this.pythonPackages = config.pythonPackages ?? [];
    this.systemPackages = config.systemPackages ?? [];
    this.cudaVersion = config.cudaVersion ?? null;
    this.baseImage = config.baseImage ?? null;
    this.dockerfile = config.dockerfile ?? null;
    this.commands = config.commands ?? [];
    this.nodeVersion = config.nodeVersion ?? "20";
    this.npmPackages = config.npmPackages ?? [];
  }

  /** Add Python packages to install. */
  addPythonPackages(packages: string[]): this {
    this.pythonPackages.push(...packages);
    return this;
  }

  /** Add system-level packages to install. */
  addSystemPackages(packages: string[]): this {
    this.systemPackages.push(...packages);
    return this;
  }

  /** Add npm packages to install. */
  addNpmPackages(packages: string[]): this {
    this.npmPackages.push(...packages);
    return this;
  }

  /** Add shell commands to run during image build. */
  addCommands(commands: string[]): this {
    this.commands.push(...commands);
    return this;
  }

  /** Serialize to a plain object. */
  toDict(): ImageConfig {
    return {
      pythonVersion: this.pythonVersion,
      pythonPackages: this.pythonPackages,
      systemPackages: this.systemPackages,
      cudaVersion: this.cudaVersion,
      baseImage: this.baseImage,
      dockerfile: this.dockerfile,
      commands: this.commands,
      nodeVersion: this.nodeVersion,
      npmPackages: this.npmPackages,
    };
  }
}
