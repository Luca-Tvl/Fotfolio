export const MAX_UPLOAD_FILE_BYTES = 30 * 1024 * 1024; // 30 MB
const MAX_ORIGINAL_BYTES = 9.5 * 1024 * 1024; // 9.5 MB (margen seguro bajo los 10 MB de Cloudinary Free)
const MAX_DIMENSION_PX = 3840; // 4K lado largo
const THUMB_TRIGGER_PX = 1000;
const THUMB_MAX_SIDE_PX = 900;

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

const ALLOWED_EXTENSIONS = /\.(jpe?g|png|webp|gif|avif)$/i;

function hasValidMagicBytes(bytes: Uint8Array): boolean {
  if (bytes.length < 12) return false;
  // JPEG
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return true;
  // PNG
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
  // GIF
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
  // WEBP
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
  // AVIF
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

async function validateAndDecodeImage(
  file: File
): Promise<{ img: HTMLImageElement; url: string; width: number; height: number }> {
  if (file.size <= 0) {
    throw new Error(`El archivo "${file.name}" está vacío o dañado.`);
  }

  if (file.size > MAX_UPLOAD_FILE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    throw new Error(
      `La foto "${file.name}" pesa ${sizeMb} MB y supera el límite máximo de 30 MB.`
    );
  }

  const mime = file.type.toLowerCase();
  if (mime && !ALLOWED_MIME_TYPES.has(mime)) {
    throw new Error(
      `Formato no soportado para "${file.name}". Solo se permiten JPG, PNG, WEBP, AVIF o GIF.`
    );
  }
  if (!mime && !ALLOWED_EXTENSIONS.test(file.name)) {
    throw new Error(
      `Formato no soportado para "${file.name}". Solo se permiten JPG, PNG, WEBP, AVIF o GIF.`
    );
  }

  const headerBytes = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  if (!hasValidMagicBytes(headerBytes)) {
    throw new Error(
      `El archivo "${file.name}" está corrupto o no es una imagen válida.`
    );
  }

  const url = URL.createObjectURL(file);
  const img = new window.Image();

  try {
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () =>
        reject(
          new Error(
            `El archivo "${file.name}" está corrupto o no se pudo leer como imagen.`
          )
        );
      img.src = url;
    });

    if (typeof img.decode === "function") {
      await img.decode();
    }

    if (!img.naturalWidth || !img.naturalHeight) {
      throw new Error(
        `El archivo "${file.name}" está corrupto (dimensiones inválidas).`
      );
    }

    return {
      img,
      url,
      width: img.naturalWidth,
      height: img.naturalHeight,
    };
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err instanceof Error
      ? err
      : new Error(`El archivo "${file.name}" está corrupto.`);
  }
}

function canvasToJpegBlob(
  canvas: HTMLCanvasElement,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) =>
    canvas.toBlob((blob) => resolve(blob), "image/jpeg", quality)
  );
}

/**
 * Redimensiona progresivamente en pasos de máximo 0.5x para evitar aliasing
 * y amplificación de grano/ruido en fotos de alta resolución (24-60 MP).
 */
function progressiveDrawToCanvas(
  img: HTMLImageElement,
  srcW: number,
  srcH: number,
  targetW: number,
  targetH: number
): HTMLCanvasElement | null {
  let currentCanvas = document.createElement("canvas");
  let currentW = srcW;
  let currentH = srcH;

  if (srcW * 0.5 > targetW) {
    currentW = Math.round(srcW * 0.5);
    currentH = Math.round(srcH * 0.5);
    currentCanvas.width = currentW;
    currentCanvas.height = currentH;
    const ctx = currentCanvas.getContext("2d");
    if (!ctx) return null;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, currentW, currentH);

    while (currentW * 0.5 > targetW) {
      const nextW = Math.round(currentW * 0.5);
      const nextH = Math.round(currentH * 0.5);
      const nextCanvas = document.createElement("canvas");
      nextCanvas.width = nextW;
      nextCanvas.height = nextH;
      const nextCtx = nextCanvas.getContext("2d");
      if (!nextCtx) break;
      nextCtx.imageSmoothingEnabled = true;
      nextCtx.imageSmoothingQuality = "high";
      nextCtx.drawImage(
        currentCanvas,
        0,
        0,
        currentW,
        currentH,
        0,
        0,
        nextW,
        nextH
      );
      currentCanvas = nextCanvas;
      currentW = nextW;
      currentH = nextH;
    }

    const finalCanvas = document.createElement("canvas");
    finalCanvas.width = targetW;
    finalCanvas.height = targetH;
    const finalCtx = finalCanvas.getContext("2d");
    if (!finalCtx) return null;
    finalCtx.imageSmoothingEnabled = true;
    finalCtx.imageSmoothingQuality = "high";
    finalCtx.drawImage(
      currentCanvas,
      0,
      0,
      currentW,
      currentH,
      0,
      0,
      targetW,
      targetH
    );
    return finalCanvas;
  }

  currentCanvas.width = targetW;
  currentCanvas.height = targetH;
  const ctx = currentCanvas.getContext("2d");
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, targetW, targetH);
  return currentCanvas;
}

/**
 * Valida peso (<=30MB), formato, magic bytes e integridad de la imagen.
 * Genera miniatura suavizada (900px) para la grilla si supera 1000px.
 */
export async function prepareImageForUpload(
  file: File,
  autoCompress = false
): Promise<{
  file: File;
  thumbFile: File | null;
  naturalWidth: number;
  naturalHeight: number;
}> {
  const { img, url, width, height } = await validateAndDecodeImage(file);
  const baseName = file.name.replace(/\.[^.]+$/, "") || "photo";

  try {
    let thumbFile: File | null = null;
    const maxSide = Math.max(width, height);
    if (maxSide > THUMB_TRIGGER_PX) {
      const thumbScale = THUMB_MAX_SIDE_PX / maxSide;
      const thumbW = Math.max(1, Math.round(width * thumbScale));
      const thumbH = Math.max(1, Math.round(height * thumbScale));
      const thumbCanvas = progressiveDrawToCanvas(
        img,
        width,
        height,
        thumbW,
        thumbH
      );
      if (thumbCanvas) {
        const thumbBlob = await canvasToJpegBlob(thumbCanvas, 0.9);
        if (thumbBlob) {
          thumbFile = new File([thumbBlob], `${baseName}-thumb.jpg`, {
            type: "image/jpeg",
          });
        }
      }
    }

    if (!autoCompress || file.size <= MAX_ORIGINAL_BYTES) {
      return {
        file,
        thumbFile,
        naturalWidth: width,
        naturalHeight: height,
      };
    }

    const scale = Math.min(1, MAX_DIMENSION_PX / maxSide);
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));
    const canvas = progressiveDrawToCanvas(img, width, height, targetW, targetH);

    if (!canvas) {
      return { file, thumbFile, naturalWidth: width, naturalHeight: height };
    }

    const qualities = [0.92, 0.85, 0.78];
    let bestBlob: Blob | null = null;

    for (const q of qualities) {
      const blob = await canvasToJpegBlob(canvas, q);
      if (!blob) continue;
      bestBlob = blob;
      if (blob.size <= MAX_ORIGINAL_BYTES) {
        break;
      }
    }

    if (!bestBlob || bestBlob.size >= file.size) {
      return { file, thumbFile, naturalWidth: width, naturalHeight: height };
    }

    const compressedFile = new File([bestBlob], `${baseName}.jpg`, {
      type: "image/jpeg",
    });

    return {
      file: compressedFile,
      thumbFile,
      naturalWidth: targetW,
      naturalHeight: targetH,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}
