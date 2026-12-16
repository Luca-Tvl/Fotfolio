import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deleteStoredImage } from "@/lib/storage";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; photoId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const { id, photoId } = await params;
  const photo = await prisma.photoItem.findFirst({
    where: {
      id: photoId,
      portfolioId: id,
      portfolio: { userId: user.id },
    },
  });

  if (!photo) {
    return NextResponse.json(
      { error: "Foto no encontrada." },
      { status: 404 }
    );
  }

  try {
    const body = await request.json();
    const data: Record<string, unknown> = {};

    if (body.title !== undefined) {
      const t = String(body.title ?? "").trim();
      data.title = t.length > 0 ? t : null;
    }

    if (body.caption !== undefined) {
      const c = String(body.caption ?? "").trim();
      data.caption = c.length > 0 ? c : null;
    }

    if (body.objectFit === "cover" || body.objectFit === "contain") {
      data.objectFit = body.objectFit;
    }

    if (typeof body.isCover === "boolean") {
      if (body.isCover) {
        const [, updated] = await prisma.$transaction([
          prisma.photoItem.updateMany({
            where: { portfolioId: id, id: { not: photo.id } },
            data: { isCover: false },
          }),
          prisma.photoItem.update({
            where: { id: photo.id },
            data: { ...data, isCover: true },
          }),
        ]);
        return NextResponse.json({ photo: updated });
      }
      data.isCover = false;
    }

    const updated = await prisma.photoItem.update({
      where: { id: photo.id },
      data,
    });

    return NextResponse.json({ photo: updated });
  } catch {
    return NextResponse.json(
      { error: "No se pudo actualizar la información de la foto." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; photoId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const { id, photoId } = await params;
  const photo = await prisma.photoItem.findFirst({
    where: {
      id: photoId,
      portfolioId: id,
      portfolio: { userId: user.id },
    },
  });

  if (!photo) {
    return NextResponse.json(
      { error: "Foto no encontrada." },
      { status: 404 }
    );
  }

  await prisma.photoItem.delete({ where: { id: photo.id } });
  await Promise.all([
    deleteStoredImage(photo.imageUrl),
    deleteStoredImage(photo.thumbUrl),
  ]);

  return NextResponse.json({ ok: true });
}
