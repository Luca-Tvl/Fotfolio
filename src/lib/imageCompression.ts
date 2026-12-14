const MAX_ORIGINAL_BYTES = 9.5 * 1024 * 1024; // 9.5 MB (margen seguro bajo los 10 MB de Cloudinary Free)
const MAX_DIMENSION_PX = 3840; // 4K lado largo

export function isAutoCompressionEnabled(): boolean {
  return process.env.NEXT_PUBLIC_AUTO_COMPRESS_IMAGES !== "false";
}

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
 * Mide las dimensiones naturales de la imagen y, si supera los 9.5 MB y la flag
 * NEXT_PUBLIC_AUTO_COMPRESS_IMAGES no está en "false", la redimensiona a máx. 3840px
 * y comprime a JPEG de alta calidad para respetar el límite gratuito de Cloudinary.
 */
export async function prepareImageForUpload(file: File): Promise<{
  file: File;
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
    return { file, naturalWidth: 1200, naturalHeight: 800 };
  }

  const { img, url, width, height } = loaded;

  try {
    if (!isAutoCompressionEnabled() || file.size <= MAX_ORIGINAL_BYTES) {
      return { file, naturalWidth: width, naturalHeight: height };
    }

    const scale = Math.min(1, MAX_DIMENSION_PX / Math.max(width, height));
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return { file, naturalWidth: width, naturalHeight: height };
    }

    ctx.drawImage(img, 0, 0, targetW, targetH);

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
      return { file, naturalWidth: width, naturalHeight: height };
    }

    const baseName = file.name.replace(/\.[^.]+$/, "") || "photo";
    const compressedFile = new File([bestBlob], `${baseName}.jpg`, {
      type: "image/jpeg",
    });

    return {
      file: compressedFile,
      naturalWidth: targetW,
      naturalHeight: targetH,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}
