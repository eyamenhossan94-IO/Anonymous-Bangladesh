import { describe, expect, it } from "vitest";
import { detectImageMime, stripImageMetadata, stripPngMetadata } from "@/lib/media/exif-strip";
import { getClientIpFromHeaders, isValidSafeUrl } from "@/lib/security/sanitize";

function makePngChunk(type: string, data: Buffer): Buffer {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  return Buffer.concat([length, typeBuf, data, crc]);
}

describe("URL & Header Sanitization", () => {
  it("accepts safe HTTP/HTTPS and upload paths while rejecting unsafe schemes and traversal", () => {
    expect(isValidSafeUrl("https://example.com/photo.jpg")).toBe(true);
    expect(isValidSafeUrl("http://localhost:3000/place")).toBe(true);
    expect(isValidSafeUrl("/uploads/2026/photo.png")).toBe(true);

    expect(isValidSafeUrl("javascript:alert(1)")).toBe(false);
    expect(isValidSafeUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
    expect(isValidSafeUrl("/uploads/../etc/passwd")).toBe(false);
    expect(isValidSafeUrl("//evil.example/payload")).toBe(false);
    expect(isValidSafeUrl("   ")).toBe(false);
  });

  it("extracts client IP from proxy headers with safe fallback", () => {
    const forwarded = new Headers({ "x-forwarded-for": "198.51.100.5, 10.0.0.1" });
    expect(getClientIpFromHeaders(forwarded)).toBe("198.51.100.5");

    const realIp = new Headers({ "x-real-ip": "198.51.100.9" });
    expect(getClientIpFromHeaders(realIp)).toBe("198.51.100.9");

    expect(getClientIpFromHeaders(new Headers())).toBe("127.0.0.1");
  });
});

describe("PNG & WebP Metadata Stripping", () => {
  it("detects PNG and WebP magic bytes and strips sensitive PNG metadata chunks", () => {
    const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const ihdr = makePngChunk("IHDR", Buffer.alloc(13));
    const exif = makePngChunk("eXIf", Buffer.from("GPSLatitude=23.81"));
    const text = makePngChunk("tEXt", Buffer.from("Author\0Secret"));
    const iend = makePngChunk("IEND", Buffer.alloc(0));
    const pngWithMeta = Buffer.concat([pngSig, ihdr, exif, text, iend]);

    expect(detectImageMime(pngWithMeta)).toBe("image/png");
    const stripped = stripPngMetadata(pngWithMeta);
    expect(stripped.includes(Buffer.from("GPSLatitude"))).toBe(false);
    expect(stripped.includes(Buffer.from("Author\0Secret"))).toBe(false);
    expect(stripped.includes(Buffer.from("IHDR"))).toBe(true);
    expect(stripped.includes(Buffer.from("IEND"))).toBe(true);

    const webpHeader = Buffer.concat([
      Buffer.from("RIFF", "ascii"),
      Buffer.from([0x24, 0x00, 0x00, 0x00]),
      Buffer.from("WEBP", "ascii")
    ]);
    expect(detectImageMime(webpHeader)).toBe("image/webp");
    expect(stripImageMetadata(webpHeader, "image/webp")).toEqual(webpHeader);
    expect(detectImageMime(Buffer.from("short"))).toBeNull();
  });
});
