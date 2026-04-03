# Wistfare JavaScript SDK

The official TypeScript/JavaScript SDK for the [Wistfare Serverless GPU Platform](https://wistfare.com).

## Installation

```bash
npm install @wistfare/sdk
```

## Quick Start

```typescript
import { endpoint, Image } from "@wistfare/sdk";

const image = new Image({ nodeVersion: "22", packages: ["@xenova/transformers"] });

export const predict = endpoint({
  name: "predict",
  gpu: "H100",
  image,
  handler: async (ctx, input) => ({ result: await ctx.onStartResult(input.prompt) }),
  onStart: async () => {
    const { pipeline } = await import("@xenova/transformers");
    return pipeline("text-generation", "Xenova/gpt2");
  },
});
```

## Features

- **TypeScript-first**: Full type safety with builder pattern
- **GPU Support**: RTX 4090, A100, H100 with per-second billing
- **Image Builder**: Define container environments with `new Image()`
- **Endpoint Types**: `endpoint`, `taskQueue`, `schedule`
- **Client**: Programmatic invocation via `WistfareClient`

## Documentation

See the [Getting Started Guide](https://github.com/Wistfare/cloud/blob/main/docs/serverless-gpu/getting-started.md).

## License

MIT
