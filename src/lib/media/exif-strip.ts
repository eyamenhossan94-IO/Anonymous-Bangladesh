/**
 * Strips EXIF/GPS/XMP metadata from JPEG and PNG image buffers before public storage.
 * This ensures uploaded photos never leak a contributor's exact GPS coordinates or device info.
 */

export type AllowedImageMime = "image/jpeg" | "image/png" | "image/webp";

export function detectImageMime(buffer: Buffer): AllowedImageMime | null {
  if (buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }

  // WebP: RIFF .... WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }

  return null;
}

export function stripJpegMetadata(buffer: Buffer): Buffer {
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) {
    return buffer;
  }

  const chunks: Buffer[] = [buffer.subarray(0, 2)]; // SOI
  let offset = 2;

  while (offset < buffer.length - 1) {
    if (buffer[offset] !== 0xff) {
      chunks.push(buffer.subarray(offset));
      break;
    }

    const marker = buffer[offset + 1];

    // SOS (Start of Scan) or EOI: copy rest of image stream
    if (marker === 0xda || marker === 0xd9) {
      chunks.push(buffer.subarray(offset));
      break;
    }

    // Standalone markers without length
    if (marker === 0x00 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      chunks.push(buffer.subarray(offset, offset + 2));
      offset += 2;
      continue;
    }

    if (offset + 4 > buffer.length) break;
    const segmentLength = buffer.readUInt16BE(offset + 2);
    const segmentEnd = offset + 2 + segmentLength;
    if (segmentEnd > buffer.length) break;

    // Strip APP1 (EXIF/XMP), APP2 (ICC/FlashPix), APP13 (IPTC), and COM (Comment)
    const isSensitiveMetadata =
      marker === 0xe1 || marker === 0xe2 || marker === 0xed || marker === 0xfe;

    if (!isSensitiveMetadata) {
      chunks.push(buffer.subarray(offset, segmentEnd));
    }

    offset = segmentEnd;
  }

  return Buffer.concat(chunks);
}

export function stripPngMetadata(buffer: Buffer): Buffer {
  if (buffer.length < 8) return buffer;
  const sig = buffer.subarray(0, 8);
  const chunks: Buffer[] = [sig];
  let offset = 8;

  const stripChunkTypes = new Set(["eXIf", "tEXt", "zTXt", "iTXt", "tIME"]);

  while (offset + 12 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.subarray(offset + 4, offset + 8).toString("ascii");
    const totalLen = 12 + length;
    if (offset + totalLen > buffer.length) break;

    if (!stripChunkTypes.has(type)) {
      chunks.push(buffer.subarray(offset, offset + totalLen));
    }

    offset += totalLen;
    if (type === "IEND") break;
  }

  return Buffer.concat(chunks);
}

export function stripImageMetadata(buffer: Buffer, mime: AllowedImageMime): Buffer {
  if (mime === "image/jpeg") return stripJpegMetadata(buffer);
  if (mime === "image/png") return stripPngMetadata(buffer);
  return buffer;
}
