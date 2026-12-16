import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const UPLOAD_DIR = path.join(process.cwd(), "storage", "uploads");

export const ALLOWED_MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

const MAX_FILE_SIZE_BYTES = 30 * 1024 * 1024; // 30 MB
const CLOUDINARY_MAX_BYTES = 9.5 * 1024 * 1024; // 9.5 MB (margen seguro bajo 10 MB)

function hasValidImageMagicBytes(bytes: Uint8Array): boolean {
  if (bytes.length < 12) return false;
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return true;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return true;
  }
  // GIF: GIF87a / GIF89a
  if (
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) &&
    bytes[5] === 0x61
  ) {
    return true;
  }
  // WEBP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return true;
  }
  // AVIF / ISO BMFF: ....ftyp(avif|avis|mif1)
  if (
    bytes[4] === 0x66 &&
    bytes[5] === 0x74 &&
    bytes[6] === 0x79 &&
    bytes[7] === 0x70
  ) {
    const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
    if (brand === "avif" || brand === "avis" || brand === "mif1") {
      return true;
    }
  }
  return false;
}

export function getR2Config() {
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucketName = process.env.R2_BUCKET_NAME?.trim();
  const publicUrl = process.env.R2_PUBLIC_URL?.trim().replace(/\/+$/, "");

  if (accountId && accessKeyId && secretAccessKey && bucketName && publicUrl) {
    return { accountId, accessKeyId, secretAccessKey, bucketName, publicUrl };
  }
  return null;
}

function createR2Client(config: NonNullable<ReturnType<typeof getR2Config>>) {
  return new S3Client({
    region: "auto",
    endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });
}

export async function createR2PresignedUpload(contentType: string) {
  const r2 = getR2Config();
  if (!r2) return null;

  const ext = ALLOWED_MIME_TO_EXT[contentType] || "jpg";
  const key = `fotfolio/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  const client = createR2Client(r2);

  const command = new PutObjectCommand({
    Bucket: r2.bucketName,
    Key: key,
    ContentType: contentType || "image/jpeg",
  });

  const uploadUrl = await getSignedUrl(client, command, { expiresIn: 600 });
  const publicUrl = `${r2.publicUrl}/${key}`;

  return { uploadUrl, publicUrl };
}

export function getCloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (cloudName && apiKey && apiSecret) {
    return { cloudName, apiKey, apiSecret };
  }
  return null;
}

export function signCloudinaryParams(
  params: Record<string, string | number>,
  apiSecret: string
): string {
  const serialized = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return crypto
    .createHash("sha1")
    .update(`${serialized}${apiSecret}`)
    .digest("hex");
}

function extractCloudinaryPublicId(imageUrl: string): string | null {
  try {
    const parsed = new URL(imageUrl);
    if (!parsed.hostname.endsWith("cloudinary.com")) return null;
    const marker = "/upload/";
    const idx = parsed.pathname.indexOf(marker);
    if (idx === -1) return null;
    let rest = parsed.pathname.slice(idx + marker.length);
    rest = rest.replace(/^v\d+\//, "");
    const lastDot = rest.lastIndexOf(".");
    return lastDot > 0 ? rest.slice(0, lastDot) : rest;
  } catch {
    return null;
  }
}

export async function ensureUploadDir() {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
}

export async function saveUploadedImage(file: File): Promise<string> {
  const ext = ALLOWED_MIME_TO_EXT[file.type];
  if (!ext) {
    throw new Error(
      "Formato de imagen no soportado. Usá JPG, PNG, WEBP, AVIF o GIF."
    );
  }

  if (file.size <= 0) {
    throw new Error("El archivo está vacío o dañado.");
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error("La imagen supera el límite máximo de 30 MB.");
  }

  const headerBuf = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  if (!hasValidImageMagicBytes(headerBuf)) {
    throw new Error(
      "El archivo está corrupto o no corresponde a un formato de imagen válido (JPG, PNG, WEBP, AVIF o GIF)."
    );
  }

  const r2 = getR2Config();
  const cloudinary = getCloudinaryConfig();

  // Preferir Cloudinary para archivos <= 9.5 MB (ej. avatares) y R2 para > 9.5 MB
  if (cloudinary && (file.size <= CLOUDINARY_MAX_BYTES || !r2)) {
    const timestamp = Math.floor(Date.now() / 1000);
    const folder = "fotfolio";
    const signature = signCloudinaryParams(
      { folder, timestamp },
      cloudinary.apiSecret
    );

    const formData = new FormData();
    formData.append("file", file);
    formData.append("api_key", cloudinary.apiKey);
    formData.append("timestamp", String(timestamp));
    formData.append("folder", folder);
    formData.append("signature", signature);

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudinary.cloudName}/image/upload`,
      { method: "POST", body: formData }
    );

    if (!res.ok) {
      const errText = await res.text();
      console.error("Cloudinary upload error:", errText);
      throw new Error("No se pudo subir la imagen a Cloudinary.");
    }

    const data = (await res.json()) as { secure_url?: string };
    if (!data.secure_url) {
      throw new Error("Cloudinary no devolvió la URL de la imagen.");
    }
    return data.secure_url;
  }

  if (r2) {
    const key = `fotfolio/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    const client = createR2Client(r2);
    const arrayBuffer = await file.arrayBuffer();

    await client.send(
      new PutObjectCommand({
        Bucket: r2.bucketName,
        Key: key,
        Body: Buffer.from(arrayBuffer),
        ContentType: file.type,
      })
    );

    return `${r2.publicUrl}/${key}`;
  }

  // Fallback local para desarrollo sin R2 ni Cloudinary
  await ensureUploadDir();

  const filename = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  const filePath = path.join(UPLOAD_DIR, filename);

  const arrayBuffer = await file.arrayBuffer();
  await fs.writeFile(filePath, Buffer.from(arrayBuffer));

  return `/api/uploads/${filename}`;
}

export async function deleteStoredImage(imageUrl: string | null | undefined) {
  if (!imageUrl) return;

  const r2 = getR2Config();
  if (r2 && imageUrl.startsWith(`${r2.publicUrl}/`)) {
    const key = imageUrl.slice(r2.publicUrl.length + 1);
    if (key) {
      try {
        const client = createR2Client(r2);
        await client.send(
          new DeleteObjectCommand({
            Bucket: r2.bucketName,
            Key: key,
          })
        );
      } catch {
        // Ignore deletion errors
      }
    }
    return;
  }

  const cloudinary = getCloudinaryConfig();
  if (cloudinary && imageUrl.includes("cloudinary.com")) {
    const publicId = extractCloudinaryPublicId(imageUrl);
    if (!publicId) return;

    const timestamp = Math.floor(Date.now() / 1000);
    const signature = signCloudinaryParams(
      { public_id: publicId, timestamp },
      cloudinary.apiSecret
    );

    const body = new URLSearchParams({
      public_id: publicId,
      api_key: cloudinary.apiKey,
      timestamp: String(timestamp),
      signature,
    });

    try {
      await fetch(
        `https://api.cloudinary.com/v1_1/${cloudinary.cloudName}/image/destroy`,
        { method: "POST", body }
      );
    } catch {
      // Ignore deletion errors
    }
    return;
  }

  if (!imageUrl.startsWith("/api/uploads/")) return;

  const filename = path.basename(imageUrl);
  // Prevent path traversal
  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) return;

  const filePath = path.join(UPLOAD_DIR, filename);
  try {
    await fs.unlink(filePath);
  } catch {
    // Ignore if file already missing
  }
}

export function getUploadFilePath(filename: string): string | null {
  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) return null;
  return path.join(UPLOAD_DIR, filename);
}
