import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { saveUploadedImage } from "@/lib/storage";
import { suggestGridDimensions } from "@/lib/utils";

interface IncomingMeta {
  imageUrl?: string;
  thumbUrl?: string | null;
  naturalWidth?: number;
  naturalHeight?: number;
  title?: string;
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const { id } = await params;
  const portfolio = await prisma.portfolio.findFirst({
    where: { id, userId: user.id },
    include: {
      photos: {
        select: { x: true, y: true, w: true, h: true },
      },
    },
  });

  if (!portfolio) {
    return NextResponse.json(
      { error: "Portfolio no encontrado." },
      { status: 404 }
    );
  }

  try {
    const contentType = request.headers.get("content-type") || "";
    const maxBottom = portfolio.photos.reduce(
      (acc, p) => Math.max(acc, p.y + p.h),
      0
    );

    let cursorX = 0;
    let cursorY = maxBottom;
    let rowMaxH = 0;

    const createdPhotos = [];

    if (contentType.includes("application/json")) {
      const body = await request.json();
      const items: IncomingMeta[] = Array.isArray(body.photos)
        ? body.photos
        : [];

      if (items.length === 0) {
        return NextResponse.json(
          { error: "No se recibieron fotos para guardar." },
          { status: 400 }
        );
      }

      for (const item of items) {
        const imageUrl = String(item.imageUrl || "").trim();
        if (!imageUrl.startsWith("https://") && !imageUrl.startsWith("/api/uploads/")) {
          continue;
        }
        const rawThumb = item.thumbUrl ? String(item.thumbUrl).trim() : "";
        const thumbUrl =
          rawThumb.startsWith("https://") || rawThumb.startsWith("/api/uploads/")
            ? rawThumb
            : null;
        const naturalWidth = Math.max(1, Number(item.naturalWidth) || 1200);
        const naturalHeight = Math.max(1, Number(item.naturalHeight) || 800);
        const { w, h } = suggestGridDimensions(naturalWidth, naturalHeight);

        if (cursorX + w > (portfolio.cols || 12)) {
          cursorX = 0;
          cursorY += rowMaxH || 4;
          rowMaxH = 0;
        }

        const photo = await prisma.photoItem.create({
          data: {
            portfolioId: portfolio.id,
            imageUrl,
            thumbUrl,
            title: item.title ? String(item.title).trim() || null : null,
            naturalWidth,
            naturalHeight,
            x: cursorX,
            y: cursorY,
            w,
            h,
          },
        });

        createdPhotos.push(photo);
        cursorX += w;
        rowMaxH = Math.max(rowMaxH, h);
      }
    } else {
      const formData = await request.formData();
      const files = formData
        .getAll("files")
        .filter((entry): entry is File => entry instanceof File);

      if (files.length === 0) {
        return NextResponse.json(
          { error: "Seleccioná al menos una foto para subir." },
          { status: 400 }
        );
      }

      let metaList: IncomingMeta[] = [];
      const rawMeta = formData.get("meta");
      if (typeof rawMeta === "string") {
        try {
          metaList = JSON.parse(rawMeta);
        } catch {
          metaList = [];
        }
      }

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const thumbEntry = formData.get(`thumb_${i}`);
        const meta = metaList[i] || {};
        const naturalWidth = Math.max(1, Number(meta.naturalWidth) || 1200);
        const naturalHeight = Math.max(1, Number(meta.naturalHeight) || 800);

        const imageUrl = await saveUploadedImage(file);
        const thumbUrl =
          thumbEntry instanceof File ? await saveUploadedImage(thumbEntry) : null;
        const { w, h } = suggestGridDimensions(naturalWidth, naturalHeight);

        if (cursorX + w > (portfolio.cols || 12)) {
          cursorX = 0;
          cursorY += rowMaxH || 4;
          rowMaxH = 0;
        }

        const photo = await prisma.photoItem.create({
          data: {
            portfolioId: portfolio.id,
            imageUrl,
            thumbUrl,
            title: meta.title ? String(meta.title).trim() || null : null,
            naturalWidth,
            naturalHeight,
            x: cursorX,
            y: cursorY,
            w,
            h,
          },
        });

        createdPhotos.push(photo);
        cursorX += w;
        rowMaxH = Math.max(rowMaxH, h);
      }
    }

    await prisma.portfolio.update({
      where: { id: portfolio.id },
      data: { updatedAt: new Date() },
    });

    return NextResponse.json({ photos: createdPhotos }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "No se pudieron subir las fotos.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
