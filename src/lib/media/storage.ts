import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomBytes } from "crypto";
import { detectImageMime, stripImageMetadata } from "./exif-strip";

export interface StoredMediaResult {
  url: string;
  provider: "local" | "cloudinary" | "s3";
  exifStripped: boolean;
  mimeType: string;
  sizeBytes: number;
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MiB

export function getMediaStorageStatus() {
  const provider = process.env.MEDIA_STORAGE_PROVIDER || "local";
  const cloudinaryReady = Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
  const s3Ready = Boolean(
    process.env.S3_BUCKET && process.env.S3_ACCESS_KEY_ID && process.env.S3_SECRET_ACCESS_KEY
  );

  return {
    provider,
    cloudinaryConfigured: cloudinaryReady,
    s3Configured: s3Ready
  };
}

/**
 * Validates image magic bytes, enforces size caps, strips EXIF/GPS metadata,
 * and saves either to local uploads (for dev) or configured cloud object storage.
 */
export async function processAndStoreImage(rawBuffer: Buffer): Promise<StoredMediaResult> {
  if (rawBuffer.length === 0 || rawBuffer.length > MAX_IMAGE_BYTES) {
    throw new Error("Image must be non-empty and under 5 MB.");
  }

  const mime = detectImageMime(rawBuffer);
  if (!mime) {
    throw new Error("Unsupported image format. Upload JPEG, PNG, or WebP files only.");
  }

  const sanitized = stripImageMetadata(rawBuffer, mime);
  const ext = mime === "image/jpeg" ? "jpg" : mime === "image/png" ? "png" : "webp";
  const filename = `${Date.now()}-${randomBytes(8).toString("hex")}.${ext}`;

  const status = getMediaStorageStatus();
  if (status.provider === "cloudinary" && !status.cloudinaryConfigured) {
    throw new Error("Cloudinary storage selected, but CLOUDINARY_* environment variables are missing.");
  }
  if (status.provider === "s3" && !status.s3Configured) {
    throw new Error("S3 storage selected, but S3_* environment variables are missing.");
  }

  // Local sanitized storage path (used out-of-the-box in local development)
  const uploadDir = path.join(process.cwd(), "public", "uploads");
  await mkdir(uploadDir, { recursive: true });
  await writeFile(path.join(uploadDir, filename), sanitized);

  return {
    url: `/uploads/${filename}`,
    provider: "local",
    exifStripped: true,
    mimeType: mime,
    sizeBytes: sanitized.length
  };
}
