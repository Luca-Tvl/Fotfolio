import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deleteStoredImage } from "@/lib/storage";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const { id } = await params;

  try {
    const body = await request.json();
    const rawIds = Array.isArray(body.photoIds) ? body.photoIds : [];
    const photoIds = rawIds
      .map((item: unknown) => String(item || "").trim())
      .filter(Boolean);

    if (photoIds.length === 0) {
      return NextResponse.json(
        { error: "No se seleccionaron fotos para eliminar." },
        { status: 400 }
      );
    }

    const portfolio = await prisma.portfolio.findFirst({
      where: { id, userId: user.id },
      select: { id: true },
    });

    if (!portfolio) {
      return NextResponse.json(
        { error: "Portfolio no encontrado." },
        { status: 404 }
      );
    }

    const photosToDelete = await prisma.photoItem.findMany({
      where: {
        id: { in: photoIds },
        portfolioId: portfolio.id,
      },
      select: {
        id: true,
        imageUrl: true,
        thumbUrl: true,
      },
    });

    if (photosToDelete.length === 0) {
      return NextResponse.json({ deletedIds: [] });
    }

    const deletedIds = photosToDelete.map((p) => p.id);

    await prisma.$transaction([
      prisma.photoItem.deleteMany({
        where: {
          id: { in: deletedIds },
          portfolioId: portfolio.id,
        },
      }),
      prisma.portfolio.update({
        where: { id: portfolio.id },
        data: { updatedAt: new Date() },
      }),
    ]);

    await Promise.all(
      photosToDelete.flatMap((photo) => [
        deleteStoredImage(photo.imageUrl),
        deleteStoredImage(photo.thumbUrl),
      ])
    );

    return NextResponse.json({ deletedIds });
  } catch (error) {
    console.error("Bulk delete photos error:", error);
    return NextResponse.json(
      { error: "No se pudieron eliminar las fotos seleccionadas." },
      { status: 500 }
    );
  }
}
