import express from "express";
import {
  MR_BUNGLES_ERRORS,
  MR_BUNGLES_MAX_BYTES,
  mrBunglesRequestSchema,
  type MrBunglesErrorCode,
} from "../shared/mrBungles";
import {
  createMrBunglesProvider,
  MrBunglesProviderError,
  MrBunglesUnavailableError,
  type MrBunglesProvider,
} from "./mrBunglesProvider";
import { createMrBunglesService, MrBunglesBusyError } from "./mrBunglesService";

export function createMrBunglesRouter({
  provider = createMrBunglesProvider(),
  now = Date.now,
}: { provider?: MrBunglesProvider; now?: () => number } = {}): express.Router {
  const router = express.Router();
  const service = createMrBunglesService({ provider, now });

  const sendProviderError = (res: express.Response, error: unknown) => {
    const code: MrBunglesErrorCode =
      error instanceof MrBunglesUnavailableError
        ? "not_configured"
        : error instanceof MrBunglesProviderError
          ? error.code
          : "provider_unavailable";
    if (code === "provider_rate_limited") res.set("Retry-After", "2");
    const { status, message } = MR_BUNGLES_ERRORS[code];
    res.status(status).json({ code, error: message });
  };

  router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (req.method !== "POST") {
      res.set("Allow", "POST");
      res.status(405).json({ error: "Only POST is supported." });
      return;
    }
    const origin = req.headers.origin;
    if (origin !== undefined) {
      let originHost: string | null = null;
      try {
        originHost = new URL(origin).host;
      } catch {
        originHost = null;
      }
      if (originHost !== req.headers.host) {
        res
          .status(403)
          .json({ error: "Cross-origin requests are not allowed." });
        return;
      }
    }
    if (req.headers["sec-fetch-site"] === "cross-site") {
      res.status(403).json({ error: "Cross-origin requests are not allowed." });
      return;
    }
    if (!req.is("application/json")) {
      res.status(415).json({ error: "Content-Type must be application/json." });
      return;
    }
    next();
  });

  router.use(express.json({ limit: MR_BUNGLES_MAX_BYTES, strict: true }));

  router.post("/", async (req, res) => {
    const parsed = mrBunglesRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Malformed Mr. Bungles digest." });
      return;
    }
    const digest = "digest" in parsed.data ? parsed.data.digest : parsed.data;
    const config = "digest" in parsed.data ? parsed.data.config : undefined;
    if (!digest.targets.length || !digest.directives.length) {
      res
        .status(422)
        .json({ error: "Mr. Bungles digest has no actionable directives." });
      return;
    }
    try {
      res.json(await service(digest, config));
    } catch (error) {
      if (error instanceof MrBunglesBusyError) {
        res.set("Retry-After", String(error.retryAfter));
        res.status(429).json({ error: error.message });
        return;
      }
      sendProviderError(res, error);
    }
  });

  router.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      const status = (err as { status?: number })?.status;
      if (status === 413) {
        res.status(413).json({ error: "Request body too large." });
        return;
      }
      if (status === 415) {
        res
          .status(415)
          .json({ error: "Content-Type must be application/json." });
        return;
      }
      res.status(400).json({ error: "Malformed request body." });
    }
  );

  return router;
}
