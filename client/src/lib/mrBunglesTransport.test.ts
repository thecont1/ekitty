import { describe, expect, it, vi } from "vitest";
import {
  isSafeTrustedMrBunglesBaseUrl,
  mrBunglesRequestOptions,
  resolvePublicMrBunglesEndpoint,
} from "../../../server/mrBunglesTransport";
import {
  isPublicMrBunglesAddress,
  isSafeMrBunglesBaseUrl,
} from "../../../shared/mrBungles";

const signal = new AbortController().signal;

describe("Mr. Bungles public provider transport", () => {
  it("classifies public, private, loopback, link-local, and mapped addresses", () => {
    for (const address of [
      "8.8.8.8",
      "1.1.1.1",
      "2606:4700:4700::1111",
      "::ffff:8.8.8.8",
    ]) {
      expect(isPublicMrBunglesAddress(address)).toBe(true);
    }
    for (const address of [
      "0.0.0.0",
      "10.0.0.1",
      "127.0.0.1",
      "169.254.1.1",
      "172.16.0.1",
      "192.168.1.1",
      "100.64.0.1",
      "224.0.0.1",
      "::",
      "::1",
      "fc00::1",
      "fe80::1",
      "ff02::1",
      "::ffff:127.0.0.1",
      "::ffff:10.0.0.1",
    ]) {
      expect(isPublicMrBunglesAddress(address)).toBe(false);
    }
  });

  it("requires public HTTPS syntax for browser-supplied endpoints", () => {
    expect(isSafeMrBunglesBaseUrl("https://api.example.com/v1")).toBe(true);
    for (const value of [
      "http://api.example.com/v1",
      "https://localhost/v1",
      "https://127.0.0.1/v1",
      "https://10.0.0.1/v1",
      "https://[::1]/v1",
      "https://user:pass@api.example.com/v1",
    ]) {
      expect(isSafeMrBunglesBaseUrl(value)).toBe(false);
    }
    expect(isSafeTrustedMrBunglesBaseUrl("http://127.0.0.1:8080/v1")).toBe(
      true
    );
  });

  it("resolves every address and rejects private or mixed DNS answers", async () => {
    const publicLookup = vi.fn(
      async () =>
        [
          { address: "93.184.216.34", family: 4 },
          { address: "8.8.8.8", family: 4 },
        ] as never
    );
    await expect(
      resolvePublicMrBunglesEndpoint("https://api.example.com/v1", publicLookup)
    ).resolves.toMatchObject({ address: "93.184.216.34" });

    const privateLookup = vi.fn(
      async () => [{ address: "10.0.0.1", family: 4 }] as never
    );
    await expect(
      resolvePublicMrBunglesEndpoint(
        "https://api.example.com/v1",
        privateLookup
      )
    ).rejects.toThrow("Private provider address");

    const mixedLookup = vi.fn(
      async () =>
        [
          { address: "93.184.216.34", family: 4 },
          { address: "127.0.0.1", family: 4 },
        ] as never
    );
    await expect(
      resolvePublicMrBunglesEndpoint("https://api.example.com/v1", mixedLookup)
    ).rejects.toThrow("Private provider address");
  });

  it("pins the connection to the validated address while preserving Host and TLS SNI", () => {
    const endpoint = {
      url: new URL("https://api.example.com:8443/v1"),
      address: "93.184.216.34",
      family: 4,
    };
    const options = mrBunglesRequestOptions(endpoint, {
      method: "POST",
      headers: { Authorization: "Bearer test" },
      body: "{}",
      signal,
    });
    expect(options).toMatchObject({
      hostname: "93.184.216.34",
      port: 8443,
      path: "/v1/chat/completions",
      servername: "api.example.com",
      headers: { Host: "api.example.com:8443", Authorization: "Bearer test" },
    });
  });
});
