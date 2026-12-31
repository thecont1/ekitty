import {
  MR_BUNGLES_ERRORS,
  MR_BUNGLES_MAX_BYTES,
  mrBunglesRequestSchema,
  type MrBunglesErrorCode,
} from "../../shared/mrBungles";
import {
  createMrBunglesProvider,
  MrBunglesProviderError,
  MrBunglesUnavailableError,
} from "../../server/mrBunglesProvider";
import {
  createMrBunglesService,
  MrBunglesBusyError,
  type MrBunglesService,
} from "../../server/mrBunglesService";
import { resolvePublicMrBunglesEndpointWithResolver } from "../../server/mrBunglesTransport";
import type { MrBunglesEndpoint } from "../../server/mrBunglesTransport";

type PagesEnvironment = Record<string, string | undefined>;

let service: MrBunglesService | undefined;

function safeErrorCode(error: unknown): MrBunglesErrorCode {
  if (error instanceof MrBunglesUnavailableError) return "not_configured";
  if (error instanceof MrBunglesProviderError) return error.code;
  return "provider_unavailable";
}

function safeErrorMessage(error: unknown): string {
  const code = safeErrorCode(error);
  return MR_BUNGLES_ERRORS[code].message;
}

function resolvePagesEndpoint(baseUrl: string) {
  return resolvePublicMrBunglesEndpointWithResolver(baseUrl, async hostname => {
    const results = await Promise.allSettled(
      [1, 28].map(async type => {
        const response = await fetch(
          `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(hostname)}&type=${type}`,
          { headers: { Accept: "application/dns-json" } }
        );
        if (!response.ok) throw new Error("Provider DNS resolution failed");
        const payload = (await response.json()) as {
          Status?: number;
          Answer?: Array<{ type: number; data: string }>;
        };
        if (payload.Status !== 0) return [];
        return (payload.Answer ?? [])
          .filter(answer => answer.type === type)
          .map(answer => answer.data);
      })
    );
    const addresses: Array<{ address: string; family: number }> = [];
    results.forEach((result, index) => {
      if (result.status !== "fulfilled") return;
      for (const address of result.value)
        addresses.push({ address, family: index === 0 ? 4 : 6 });
    });
    if (!addresses.length) throw new Error("Provider DNS resolution failed");
    return addresses;
  });
}

function decodeChunkedBody(bytes: Uint8Array) {
  const decoder = new TextDecoder();
  const parts: Uint8Array[] = [];
  let offset = 0;
  while (offset < bytes.byteLength) {
    let lineEnd = offset;
    while (
      lineEnd + 1 < bytes.byteLength &&
      !(bytes[lineEnd] === 13 && bytes[lineEnd + 1] === 10)
    )
      lineEnd++;
    if (lineEnd + 1 >= bytes.byteLength)
      throw new Error("Malformed chunked response");
    const size = Number.parseInt(
      decoder.decode(bytes.subarray(offset, lineEnd)).split(";", 1)[0],
      16
    );
    if (!Number.isFinite(size) || size < 0)
      throw new Error("Malformed chunk size");
    offset = lineEnd + 2;
    if (size === 0) break;
    if (offset + size + 2 > bytes.byteLength)
      throw new Error("Malformed chunked response");
    parts.push(bytes.slice(offset, offset + size));
    if (bytes[offset + size] !== 13 || bytes[offset + size + 1] !== 10)
      throw new Error("Malformed chunked response");
    offset += size + 2;
  }
  const decoded = new Uint8Array(
    parts.reduce((total, part) => total + part.byteLength, 0)
  );
  let writeOffset = 0;
  for (const part of parts) {
    decoded.set(part, writeOffset);
    writeOffset += part.byteLength;
  }
  return decoded;
}

async function requestPagesEndpoint(
  endpoint: MrBunglesEndpoint,
  options: {
    method: string;
    headers: Record<string, string>;
    body: string;
    signal: AbortSignal;
  }
) {
  const { connect } = await import("cloudflare:sockets");
  const { url } = endpoint;
  const hostname = url.hostname.replace(/^\[|\]$/g, "");
  const socket = connect(
    { hostname: endpoint.address, port: Number(url.port || 443) },
    { secureTransport: "starttls" }
  );
  const secureSocket = socket.startTls({ expectedServerHostname: hostname });
  const encoder = new TextEncoder();
  const path = `${url.pathname.replace(/\/+$/, "")}/chat/completions`;
  const headers = {
    ...options.headers,
    Host: url.host,
    "Accept-Encoding": "identity",
    "Content-Length": String(encoder.encode(options.body).byteLength),
    Connection: "close",
  };
  const requestText = [
    `${options.method} ${path} HTTP/1.1`,
    ...Object.entries(headers).map(([name, value]) => `${name}: ${value}`),
    "",
    options.body,
  ].join("\r\n");

  let onAbort: (() => void) | undefined;
  const aborted = new Promise<never>((_, reject) => {
    onAbort = () => {
      void secureSocket.close();
      reject(
        options.signal.reason ?? new DOMException("Aborted", "AbortError")
      );
    };
    if (options.signal.aborted) onAbort();
    else options.signal.addEventListener("abort", onAbort, { once: true });
  });

  try {
    const writer = secureSocket.writable.getWriter();
    await writer.write(encoder.encode(requestText));
    await writer.close();
    writer.releaseLock();
    await secureSocket.opened;

    const read = async () => {
      const reader = secureSocket.readable.getReader();
      const chunks: Uint8Array[] = [];
      let bytes = 0;
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          bytes += value.byteLength;
          if (bytes > 65_536) throw new Error("Provider response too large");
          chunks.push(value);
        }
      } finally {
        reader.releaseLock();
      }
      const responseBytes = new Uint8Array(bytes);
      let offset = 0;
      for (const chunk of chunks) {
        responseBytes.set(chunk, offset);
        offset += chunk.byteLength;
      }
      const responseText = new TextDecoder().decode(responseBytes);
      const boundary = responseText.indexOf("\r\n\r\n");
      if (boundary === -1) throw new Error("Malformed provider response");
      const [head, bodyText] = [
        responseText.slice(0, boundary),
        responseText.slice(boundary + 4),
      ];
      const [statusLine, ...headerLines] = head.split("\r\n");
      const status = Number(statusLine.split(" ")[1]);
      if (!Number.isInteger(status))
        throw new Error("Malformed provider status");
      const headers = new Headers();
      for (const line of headerLines) {
        const colon = line.indexOf(":");
        if (colon === -1) continue;
        headers.append(
          line.slice(0, colon).trim(),
          line.slice(colon + 1).trim()
        );
      }
      const bodyBytes = encoder.encode(bodyText);
      const decoded = headers
        .get("transfer-encoding")
        ?.toLowerCase()
        .includes("chunked")
        ? decodeChunkedBody(bodyBytes)
        : bodyBytes;
      const bodyless = status === 204 || status === 205 || status === 304;
      return new Response(bodyless ? null : decoded, { status, headers });
    };

    return await Promise.race([read(), aborted]);
  } finally {
    if (onAbort) options.signal.removeEventListener("abort", onAbort);
    await secureSocket.close().catch(() => undefined);
  }
}

function getService(env: PagesEnvironment) {
  service ??= createMrBunglesService({
    provider: createMrBunglesProvider(env as NodeJS.ProcessEnv, fetch, {
      resolve: resolvePagesEndpoint,
      request: requestPagesEndpoint,
    }),
  });
  return service;
}

function json(body: unknown, status = 200, headers?: Record<string, string>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...headers,
    },
  });
}

class RequestBodyTooLargeError extends Error {}

async function readRequestBody(request: Request) {
  if (!request.body) return new Uint8Array();
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MR_BUNGLES_MAX_BYTES) throw new RequestBodyTooLargeError();
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const body = new Uint8Array(bytes);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

function providerError(error: unknown) {
  const code = safeErrorCode(error);
  const { status, message } = MR_BUNGLES_ERRORS[code];
  return json(
    { code, error: message },
    status,
    code === "provider_rate_limited" ? { "Retry-After": "2" } : undefined
  );
}

export async function handleMrBunglesRequestInner(
  request: Request,
  env: PagesEnvironment,
  handler: MrBunglesService = getService(env)
) {
  if (request.method !== "POST") {
    return json(
      {
        code: "not_configured",
        error: MR_BUNGLES_ERRORS.not_configured.message,
      },
      405,
      { Allow: "POST" }
    );
  }

  const origin = request.headers.get("origin");
  if (origin !== null) {
    let originHost: string | null = null;
    try {
      originHost = new URL(origin).host;
    } catch {
      originHost = null;
    }
    if (originHost !== request.headers.get("host")) {
      return json(
        {
          code: "provider_unavailable",
          error: "Cross-origin requests are not allowed.",
        },
        403
      );
    }
  }
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return json(
      {
        code: "provider_unavailable",
        error: "Cross-origin requests are not allowed.",
      },
      403
    );
  }

  const contentType = request.headers
    .get("content-type")
    ?.split(";", 1)[0]
    .trim()
    .toLowerCase();
  if (contentType !== "application/json") {
    return json(
      {
        code: "provider_unavailable",
        error: "Content-Type must be application/json.",
      },
      415
    );
  }

  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > MR_BUNGLES_MAX_BYTES) {
    return json(
      { code: "provider_unavailable", error: "Request body too large." },
      413
    );
  }

  let body: unknown;
  try {
    const bytes = await readRequestBody(request);
    body = JSON.parse(new TextDecoder().decode(bytes));
  } catch (error) {
    if (error instanceof RequestBodyTooLargeError)
      return json(
        { code: "provider_unavailable", error: "Request body too large." },
        413
      );
    return json(
      { code: "provider_unavailable", error: "Malformed request body." },
      400
    );
  }

  const parsed = mrBunglesRequestSchema.safeParse(body);
  if (!parsed.success) {
    return json(
      { code: "provider_unavailable", error: "Malformed Mr. Bungles digest." },
      400
    );
  }
  const digest = "digest" in parsed.data ? parsed.data.digest : parsed.data;
  const config = "digest" in parsed.data ? parsed.data.config : undefined;
  if (!digest.targets.length || !digest.directives.length) {
    return json(
      {
        code: "provider_unavailable",
        error: "Mr. Bungles digest has no actionable directives.",
      },
      422
    );
  }

  try {
    return json(await handler(digest, config));
  } catch (error) {
    if (error instanceof MrBunglesBusyError) {
      return json({ error: error.message }, 429, {
        "Retry-After": String(error.retryAfter),
      });
    }
    return providerError(error);
  }
}

export async function handleMrBunglesRequest(
  request: Request,
  env: PagesEnvironment,
  handler?: MrBunglesService
) {
  try {
    return await handleMrBunglesRequestInner(request, env, handler);
  } catch (error) {
    return providerError(error);
  }
}

export const onRequest = async (context: {
  request: Request;
  env: PagesEnvironment;
}) => handleMrBunglesRequest(context.request, context.env);
