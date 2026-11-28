import { describe, expect, it } from "vitest";
import { parseRange } from "../src/core/range";
import app from "../src/index";

describe("parseRange", () => {
  it("retorna null cuando no hay cabecera o está vacía", () => {
    expect(parseRange(undefined, 100)).toBeNull();
    expect(parseRange(null, 100)).toBeNull();
    expect(parseRange("", 100)).toBeNull();
    expect(parseRange("   ", 100)).toBeNull();
  });

  it("parsea rangos válidos bytes=a-b, bytes=a- y bytes=-n", () => {
    expect(parseRange("bytes=0-1", 100)).toEqual({ start: 0, end: 1 });
    expect(parseRange("bytes=0-0", 100)).toEqual({ start: 0, end: 0 });
    expect(parseRange("bytes=10-99", 100)).toEqual({ start: 10, end: 99 });
    expect(parseRange("bytes=10-500", 100)).toEqual({ start: 10, end: 99 });
    expect(parseRange("bytes=10-", 100)).toEqual({ start: 10, end: 99 });
    expect(parseRange("bytes=0-", 100)).toEqual({ start: 0, end: 99 });
    expect(parseRange("bytes=-10", 100)).toEqual({ start: 90, end: 99 });
    expect(parseRange("bytes=-200", 100)).toEqual({ start: 0, end: 99 });
    expect(parseRange("BYTES=0-3", 10)).toEqual({ start: 0, end: 3 });
  });

  it("retorna invalid para rangos malformados, múltiples o fuera de rango", () => {
    expect(parseRange("items=0-10", 100)).toBe("invalid");
    expect(parseRange("bytes=0-1, 2-3", 100)).toBe("invalid");
    expect(parseRange("bytes=-", 100)).toBe("invalid");
    expect(parseRange("bytes=abc-def", 100)).toBe("invalid");
    expect(parseRange("bytes=50-10", 100)).toBe("invalid");
    expect(parseRange("bytes=100-150", 100)).toBe("invalid");
    expect(parseRange("bytes=100-", 100)).toBe("invalid");
    expect(parseRange("bytes=-0", 100)).toBe("invalid");
    expect(parseRange("bytes=0-0", 0)).toBe("invalid");
    expect(parseRange("bytes=0-1", -1)).toBe("invalid");
  });
});

describe("GET/HEAD /video/:file.mp4", () => {
  const payload = new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);

  function makeAssets(status = 200, etag = '"v1"') {
    const seenRequests: Request[] = [];
    const fetcher = {
      async fetch(input: RequestInfo | URL, init?: RequestInit) {
        const req = input instanceof Request ? input : new Request(input, init);
        seenRequests.push(req);
        if (status !== 200) {
          return new Response("Not found", { status });
        }
        const headers = new Headers({ "Content-Type": "video/mp4" });
        if (etag) headers.set("ETag", etag);
        return new Response(payload, { status: 200, headers });
      },
    } as unknown as Fetcher;
    return { fetcher, seenRequests };
  }

  it("responde 200 completo sin Range y no reenvía Range a ASSETS", async () => {
    const { fetcher, seenRequests } = makeAssets();
    const res = await app.request("/video/demo.mp4", undefined, { ASSETS: fetcher });
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("video/mp4");
    expect(res.headers.get("Accept-Ranges")).toBe("bytes");
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=3600");
    expect(res.headers.get("ETag")).toBe('"v1"');
    expect(res.headers.get("Content-Length")).toBe("10");
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(payload);
    expect(seenRequests).toHaveLength(1);
    expect(seenRequests[0].headers.has("range")).toBe(false);
  });

  it("responde 206 con slice exacto para bytes=2-5 y sin reenviar Range a ASSETS", async () => {
    const { fetcher, seenRequests } = makeAssets();
    const res = await app.request(
      "/video/demo.mp4",
      { headers: { Range: "bytes=2-5" } },
      { ASSETS: fetcher },
    );
    expect(res.status).toBe(206);
    expect(res.headers.get("Content-Range")).toBe("bytes 2-5/10");
    expect(res.headers.get("Content-Length")).toBe("4");
    expect(res.headers.get("Accept-Ranges")).toBe("bytes");
    expect(res.headers.get("ETag")).toBe('"v1"');
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(new Uint8Array([2, 3, 4, 5]));
    expect(seenRequests[0].headers.has("range")).toBe(false);
  });

  it("responde HEAD 200 y HEAD 206 sin cuerpo pero con Content-Length", async () => {
    const { fetcher } = makeAssets();
    const headFull = await app.request("/video/demo.mp4", { method: "HEAD" }, { ASSETS: fetcher });
    expect(headFull.status).toBe(200);
    expect(headFull.headers.get("Content-Length")).toBe("10");
    expect(headFull.headers.get("Accept-Ranges")).toBe("bytes");
    expect((await headFull.arrayBuffer()).byteLength).toBe(0);

    const headRange = await app.request(
      "/video/demo.mp4",
      { method: "HEAD", headers: { Range: "bytes=-3" } },
      { ASSETS: fetcher },
    );
    expect(headRange.status).toBe(206);
    expect(headRange.headers.get("Content-Range")).toBe("bytes 7-9/10");
    expect(headRange.headers.get("Content-Length")).toBe("3");
    expect((await headRange.arrayBuffer()).byteLength).toBe(0);
  });

  it("responde 416 con Content-Range bytes */size para Range inválido o fuera de rango", async () => {
    const { fetcher } = makeAssets();
    const res = await app.request(
      "/video/demo.mp4",
      { headers: { Range: "bytes=20-30" } },
      { ASSETS: fetcher },
    );
    expect(res.status).toBe(416);
    expect(res.headers.get("Content-Range")).toBe("bytes */10");
    expect((await res.arrayBuffer()).byteLength).toBe(0);
  });

  it("propaga la respuesta si ASSETS devuelve error", async () => {
    const { fetcher } = makeAssets(404);
    const res = await app.request("/video/missing.mp4", undefined, { ASSETS: fetcher });
    expect(res.status).toBe(404);
  });
});
