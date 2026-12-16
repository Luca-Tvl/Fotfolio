import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  ALLOWED_MIME_TO_EXT,
  createR2PresignedUpload,
  getR2Config,
} from "@/lib/storage";

const MAX_R2_FILE_BYTES = 30 * 1024 * 1024; // 30 MB

interface PresignFileReq {
  contentType?: string;
  size?: number;
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  if (!getR2Config()) {
    return NextResponse.json({ direct: false });
  }

  try {
    const body = await request.json();
    const files: PresignFileReq[] = Array.isArray(body.files) ? body.files : [];

    if (files.length === 0) {
      return NextResponse.json(
        { error: "No se recibieron archivos para firmar." },
        { status: 400 }
      );
    }

    const uploads = [];
    for (const file of files) {
      const contentType = String(file.contentType || "image/jpeg").trim();
      if (!ALLOWED_MIME_TO_EXT[contentType]) {
        return NextResponse.json(
          {
            error:
              "Formato de imagen no soportado. Usá JPG, PNG, WEBP, AVIF o GIF.",
          },
          { status: 400 }
        );
      }

      if (typeof file.size === "number") {
        if (file.size <= 0) {
          return NextResponse.json(
            { error: "El archivo está vacío o corrupto." },
            { status: 400 }
          );
        }
        if (file.size > MAX_R2_FILE_BYTES) {
          return NextResponse.json(
            { error: "La imagen supera el límite máximo de 30 MB." },
            { status: 400 }
          );
        }
      }

      const signed = await createR2PresignedUpload(contentType);
      if (!signed) {
        return NextResponse.json({ direct: false });
      }
      uploads.push({ ...signed, contentType });
    }

    return NextResponse.json({ direct: true, uploads });
  } catch (error) {
    console.error("R2 presign error:", error);
    return NextResponse.json(
      { error: "No se pudo generar la autorización de subida a R2." },
      { status: 500 }
    );
  }
}
