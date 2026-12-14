const MAX_ORIGINAL_BYTES = 9.5 * 1024 * 1024; // 9.5 MB (margen seguro bajo los 10 MB de Cloudinary Free)
const MAX_DIMENSION_PX = 3840; // 4K lado largo
const THUMB_TRIGGER_PX = 1000;
const THUMB_MAX_SIDE_PX = 900;

function loadImageDimensions(
  file: File
): Promise<{ img: HTMLImageElement; url: string; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      resolve({
        img,
        url,
        width: img.naturalWidth || 1200,
        height: img.naturalHeight || 800,
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("No se pudo leer la imagen."));
    };
    img.src = url;
  });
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

  // Paso 1: si hay que reducir más de la mitad, bajar en mitades sucesivas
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
 * Mide la imagen, genera siempre una miniatura suavizada (1600px) para evitar
 * pixelado/aliasing en la grilla cuando la foto supera 1800px, y mantiene el
 * archivo original intacto (salvo que AUTO_COMPRESS_IMAGES="true").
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
  let loaded: {
    img: HTMLImageElement;
    url: string;
    width: number;
    height: number;
  } | null = null;

  try {
    loaded = await loadImageDimensions(file);
  } catch {
    return {
      file,
      thumbFile: null,
      naturalWidth: 1200,
      naturalHeight: 800,
    };
  }

  const { img, url, width, height } = loaded;
  const baseName = file.name.replace(/\.[^.]+$/, "") || "photo";

  try {
    // 1. Generar miniatura suavizada para la grilla si es de alta resolución (>1800px)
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

    // 2. Mantener original intacto salvo que autoCompress esté activo y supere 9.5MB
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
