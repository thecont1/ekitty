import { lookup } from "node:dns/promises";
import { request as httpsRequest } from "node:https";
import { isIP } from "node:net";
import {
  isPublicMrBunglesAddress,
  isSafeMrBunglesBaseUrl,
} from "../shared/mrBungles";

export type MrBunglesEndpoint = {
  url: URL;
  address: string;
  family: number;
};

type AddressResolver = (
  hostname: string
) => Promise<Array<{ address: string; family: number }>>;

type RequestOptions = {
  method: string;
  headers: Record<string, string>;
  body: string;
  signal: AbortSignal;
};

export function mrBunglesRequestOptions(
  endpoint: MrBunglesEndpoint,
  options: RequestOptions
) {
  const { url } = endpoint;
  const hostname = url.hostname.replace(/^\[|\]$/g, "");
  return {
    hostname: endpoint.address,
    port: Number(url.port || 443),
    path: `${url.pathname.replace(/\/+$/, "")}/chat/completions`,
    method: options.method,
    headers: { ...options.headers, Host: url.host },
    servername: isIP(hostname) ? undefined : hostname,
    signal: options.signal,
  };
}

export function isSafeTrustedMrBunglesBaseUrl(value: string) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.username || url.password || url.search || url.hash) return false;
  const hostname = url.hostname.toLowerCase();
  const loopback = ["localhost", "127.0.0.1", "[::1]", "::1"].includes(
    hostname
  );
  if (url.protocol !== "https:" && !(url.protocol === "http:" && loopback))
    return false;
  if (
    !loopback &&
    /^(?:0\.|10\.|127\.|169\.254\.|172\.(?:1[6-9]|2\d|3[01])\.|192\.168\.)/.test(
      hostname
    )
  )
    return false;
  if (!loopback && /^\[(?:fc|fd|fe80)/i.test(hostname)) return false;
  return true;
}

export async function resolvePublicMrBunglesEndpointWithResolver(
  baseUrl: string,
  resolveAddresses: AddressResolver
): Promise<MrBunglesEndpoint> {
  if (!isSafeMrBunglesBaseUrl(baseUrl)) throw new Error("Unsafe provider URL");
  const url = new URL(baseUrl);
  const hostname = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  const literalFamily = isIP(hostname);
  if (literalFamily) {
    if (!isPublicMrBunglesAddress(hostname))
      throw new Error("Private provider address");
    return { url, address: hostname, family: literalFamily };
  }
  const addresses = await resolveAddresses(hostname);
  if (
    !addresses.length ||
    addresses.some(item => !isPublicMrBunglesAddress(item.address))
  ) {
    throw new Error("Private provider address");
  }
  return { url, address: addresses[0].address, family: addresses[0].family };
}

export async function resolvePublicMrBunglesEndpoint(
  baseUrl: string,
  lookupFn: typeof lookup = lookup
): Promise<MrBunglesEndpoint> {
  return resolvePublicMrBunglesEndpointWithResolver(baseUrl, hostname =>
    lookupFn(hostname, { all: true, verbatim: true })
  );
}

export function requestMrBunglesEndpoint(
  endpoint: MrBunglesEndpoint,
  options: RequestOptions
): Promise<Response> {
  return new Promise((resolve, reject) => {
    const req = httpsRequest(
      mrBunglesRequestOptions(endpoint, options),
      res => {
        const chunks: Buffer[] = [];
        let bytes = 0;
        res.on("data", chunk => {
          bytes += chunk.length;
          if (bytes > 65536) {
            res.destroy();
            reject(new Error("Provider response too large"));
            return;
          }
          chunks.push(chunk);
        });
        res.on("end", () => {
          try {
            const headers = new Headers();
            for (const [name, value] of Object.entries(res.headers)) {
              if (Array.isArray(value))
                value.forEach(item => headers.append(name, item));
              else if (value !== undefined) headers.set(name, value);
            }
            const status = res.statusCode ?? 502;
            const body =
              status === 204 || status === 205 || status === 304
                ? null
                : Buffer.concat(chunks);
            resolve(new Response(body, { status, headers }));
          } catch (error) {
            reject(error);
          }
        });
        res.on("error", reject);
      }
    );
    req.on("error", reject);
    req.end(options.body);
  });
}
