import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface LayoutEntry {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export async function PUT(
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
    select: { id: true, cols: true },
  });

  if (!portfolio) {
    return NextResponse.json(
      { error: "Portfolio no encontrado." },
      { status: 404 }
    );
  }

  try {
    const body = await request.json();
    const items: LayoutEntry[] = Array.isArray(body.items) ? body.items : [];

    const maxCols = Math.max(12, Math.min(24, portfolio.cols || 12));

    await prisma.$transaction([
      ...items.map((item) =>
        prisma.photoItem.updateMany({
          where: {
            id: String(item.id),
            portfolioId: portfolio.id,
          },
          data: {
            x: Math.max(
              0,
              Math.min(maxCols - 1, Math.round(Number(item.x) || 0))
            ),
            y: Math.max(0, Math.round(Number(item.y) || 0)),
            w: Math.max(1, Math.min(maxCols, Math.round(Number(item.w) || 4))),
            h: Math.max(1, Math.min(24, Math.round(Number(item.h) || 4))),
          },
        })
      ),
      prisma.portfolio.update({
        where: { id: portfolio.id },
        data: { updatedAt: new Date() },
      }),
    ]);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Save layout error:", error);
    return NextResponse.json(
      { error: "No se pudo guardar el diseño de la grilla." },
      { status: 500 }
    );
  }
}
