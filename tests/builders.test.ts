import { describe, it } from "node:test";
import * as assert from "node:assert/strict";
import { endpoint, func, taskQueue, schedule } from "../src/builders.js";
import { Image } from "../src/image.js";

describe("endpoint()", () => {
  it("creates an endpoint definition with defaults", () => {
    function predict() {
      return "ok";
    }
    const def = endpoint(predict as any);
    assert.equal(def.config.invokeType, "endpoint");
    assert.equal(def.config.name, "predict");
    assert.equal(def.config.scaling?.keepWarm, 180);
    assert.equal(def.config.resources?.cpu, 1);
    assert.equal(def.config.resources?.memory, "512Mi");
    assert.equal(def.config.timeout, 300);
    assert.equal(def.handler, predict);
    assert.equal(def.onStart, null);
  });

  it("accepts custom options", () => {
    const def = endpoint(() => {}, {
      name: "my-endpoint",
      gpu: "a100-40gb",
      gpuCount: 2,
      memory: "4Gi",
      timeout: 600,
      maxInstances: 20,
    });
    assert.equal(def.config.name, "my-endpoint");
    assert.equal(def.config.resources?.gpu, "a100-40gb");
    assert.equal(def.config.resources?.gpuCount, 2);
    assert.equal(def.config.resources?.memory, "4Gi");
    assert.equal(def.config.timeout, 600);
    assert.equal(def.config.scaling?.maxInstances, 20);
  });

  it("supports setOnStart", () => {
    const def = endpoint(() => {});
    const startFn = async () => ({ model: "loaded" });
    const result = def.setOnStart(startFn);
    assert.equal(def.onStart, startFn);
    assert.equal(result, def); // returns self for chaining
  });
});

describe("func()", () => {
  it("creates a function definition", () => {
    function transform() {
      return "done";
    }
    const def = func(transform as any);
    assert.equal(def.config.invokeType, "function");
    assert.equal(def.config.name, "transform");
    assert.equal(def.config.resources?.gpuCount, 0);
  });

  it("sets gpuCount to 1 when gpu is specified", () => {
    const def = func(() => {}, { gpu: "l4" });
    assert.equal(def.config.resources?.gpu, "l4");
    assert.equal(def.config.resources?.gpuCount, 1);
  });
});

describe("taskQueue()", () => {
  it("creates a task queue definition with low keepWarm", () => {
    const def = taskQueue(() => {});
    assert.equal(def.config.invokeType, "task_queue");
    assert.equal(def.config.scaling?.keepWarm, 10);
  });

  it("allows overriding keepWarm", () => {
    const def = taskQueue(() => {}, { keepWarm: 300 });
    assert.equal(def.config.scaling?.keepWarm, 300);
  });
});

describe("schedule()", () => {
  it("creates a schedule definition with cron", () => {
    const def = schedule(() => {}, { cron: "0 2 * * *", timeout: 600 });
    assert.equal(def.config.invokeType, "schedule");
    assert.equal(def.config.cron, "0 2 * * *");
    assert.equal(def.config.timeout, 600);
  });

  it("works without cron", () => {
    const def = schedule(() => {});
    assert.equal(def.config.invokeType, "schedule");
    assert.equal(def.config.cron, undefined);
  });
});

describe("Image", () => {
  it("creates an image with defaults", () => {
    const img = new Image();
    assert.equal(img.nodeVersion, "20");
    assert.equal(img.pythonVersion, "3.11");
    assert.deepEqual(img.pythonPackages, []);
    assert.deepEqual(img.npmPackages, []);
    assert.equal(img.cudaVersion, null);
  });

  it("supports builder pattern", () => {
    const img = new Image({ cudaVersion: "12.4" })
      .addNpmPackages(["sharp"])
      .addSystemPackages(["libgl1"])
      .addCommands(["echo hello"]);

    assert.equal(img.cudaVersion, "12.4");
    assert.deepEqual(img.npmPackages, ["sharp"]);
    assert.deepEqual(img.systemPackages, ["libgl1"]);
    assert.deepEqual(img.commands, ["echo hello"]);
  });

  it("serializes to dict", () => {
    const img = new Image({ nodeVersion: "22", npmPackages: ["express"] });
    const dict = img.toDict();
    assert.equal(dict.nodeVersion, "22");
    assert.deepEqual(dict.npmPackages, ["express"]);
    assert.equal(dict.pythonVersion, "3.11");
  });

  it("can be passed as image option to builders", () => {
    const img = new Image({ cudaVersion: "12.4", npmPackages: ["onnxruntime-node"] });
    const def = endpoint(() => {}, { gpu: "a100-40gb", image: img });
    assert.equal(def.config.image?.cudaVersion, "12.4");
    assert.deepEqual(def.config.image?.npmPackages, ["onnxruntime-node"]);
  });
});
