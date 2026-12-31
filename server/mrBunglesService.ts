import { createHash } from "node:crypto";
import type {
  MrBunglesDigest,
  MrBunglesProviderConfig,
  MrBunglesReply,
} from "../shared/mrBungles";
import { MR_BUNGLES_CACHE_MS } from "../shared/mrBungles";
import {
  createMrBunglesProvider,
  MrBunglesProviderError,
  type MrBunglesProvider,
} from "./mrBunglesProvider";

const MR_BUNGLES_CACHE_ENTRIES = 64;
const MR_BUNGLES_INFLIGHT_MAX = 4;
const MR_BUNGLES_CALLS_PER_WINDOW = 30;
const MR_BUNGLES_WINDOW_MS = 60_000;

export class MrBunglesBusyError extends Error {
  constructor(
    message: string,
    public readonly retryAfter: number
  ) {
    super(message);
    this.name = "MrBunglesBusyError";
  }
}

export type MrBunglesService = (
  digest: MrBunglesDigest,
  config?: MrBunglesProviderConfig
) => Promise<MrBunglesReply>;

export function createMrBunglesService({
  provider = createMrBunglesProvider(),
  now = Date.now,
}: {
  provider?: MrBunglesProvider;
  now?: () => number;
} = {}): MrBunglesService {
  const cache = new Map<string, { expires: number; reply: MrBunglesReply }>();
  const inflight = new Map<string, Promise<MrBunglesReply>>();
  const callTimestamps: number[] = [];

  return async (digest, config) => {
    const key = createHash("sha256")
      .update(JSON.stringify(config ? { digest, config } : digest))
      .digest("hex");
    const nowMs = now();
    cache.forEach((entry, cacheKey) => {
      if (entry.expires <= nowMs) cache.delete(cacheKey);
    });
    const hit = cache.get(key);
    if (hit) return hit.reply;

    const pending = inflight.get(key);
    if (pending) return pending;

    if (inflight.size >= MR_BUNGLES_INFLIGHT_MAX) {
      throw new MrBunglesBusyError("Mr. Bungles is busy.", 1);
    }
    const cutoff = nowMs - MR_BUNGLES_WINDOW_MS;
    while (callTimestamps.length && callTimestamps[0] <= cutoff)
      callTimestamps.shift();
    if (callTimestamps.length >= MR_BUNGLES_CALLS_PER_WINDOW) {
      throw new MrBunglesBusyError("Mr. Bungles rate limit reached.", 60);
    }
    callTimestamps.push(nowMs);

    const task = (async (): Promise<MrBunglesReply> => {
      const utterance = await provider(digest, config);
      let targetId: string | undefined;
      for (const directive of digest.directives) {
        if (
          directive.text === utterance &&
          (targetId === undefined || directive.targetId < targetId)
        )
          targetId = directive.targetId;
      }
      if (targetId === undefined) {
        throw new MrBunglesProviderError("ungrounded_reply");
      }
      const reply: MrBunglesReply = { targetId, utterance };
      if (cache.size >= MR_BUNGLES_CACHE_ENTRIES) {
        const oldest = cache.keys().next().value;
        if (oldest !== undefined) cache.delete(oldest);
      }
      cache.set(key, { expires: now() + MR_BUNGLES_CACHE_MS, reply });
      return reply;
    })();

    inflight.set(key, task);
    try {
      return await task;
    } finally {
      inflight.delete(key);
    }
  };
}
