import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deleteStoredImage } from "@/lib/storage";
import { slugify } from "@/lib/utils";

export async function GET(
  _request: Request,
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
        orderBy: [{ y: "asc" }, { x: "asc" }, { createdAt: "asc" }],
      },
    },
  });

  if (!portfolio) {
    return NextResponse.json(
      { error: "Portfolio no encontrado." },
      { status: 404 }
    );
  }

  return NextResponse.json({ portfolio, username: user.username });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const { id } = await params;
  const existing = await prisma.portfolio.findFirst({
    where: { id, userId: user.id },
  });

  if (!existing) {
    return NextResponse.json(
      { error: "Portfolio no encontrado." },
      { status: 404 }
    );
  }

  try {
    const body = await request.json();
    const data: Record<string, unknown> = {};

    if (typeof body.title === "string") {
      const title = body.title.trim();
      if (!title) {
        return NextResponse.json(
          { error: "El título no puede estar vacío." },
          { status: 400 }
        );
      }
      data.title = title;
    }

    if (typeof body.slug === "string") {
      const nextSlug = slugify(body.slug);
      if (!nextSlug) {
        return NextResponse.json(
          { error: "El enlace personalizado (slug) no es válido." },
          { status: 400 }
        );
      }
      if (nextSlug !== existing.slug) {
        const collision = await prisma.portfolio.findUnique({
          where: { userId_slug: { userId: user.id, slug: nextSlug } },
        });
        if (collision) {
          return NextResponse.json(
            { error: "Ya tenés otro portfolio con ese enlace (slug)." },
            { status: 409 }
          );
        }
        data.slug = nextSlug;
      }
    }

    if (body.description !== undefined) {
      const desc = String(body.description ?? "").trim();
      data.description = desc.length > 0 ? desc : null;
    }

    if (typeof body.isPublic === "boolean") {
      data.isPublic = body.isPublic;
    }

    if (body.theme === "dark" || body.theme === "light") {
      data.theme = body.theme;
    }

    if (typeof body.cols === "number") {
      data.cols = Math.max(12, Math.min(24, Math.round(body.cols)));
    }

    if (typeof body.maxWidth === "number") {
      const rounded = Math.round(body.maxWidth);
      data.maxWidth =
        rounded === 0 ? 0 : Math.max(500, Math.min(2400, rounded));
    }

    if (typeof body.gap === "number") {
      data.gap = Math.max(0, Math.min(48, Math.round(body.gap)));
    }

    if (typeof body.rowHeight === "number") {
      data.rowHeight = Math.max(40, Math.min(200, Math.round(body.rowHeight)));
    }

    if (typeof body.compactVertical === "boolean") {
      data.compactVertical = body.compactVertical;
    }

    const updated = await prisma.portfolio.update({
      where: { id: existing.id },
      data,
    });

    return NextResponse.json({ portfolio: updated });
  } catch (error) {
    console.error("Update portfolio error:", error);
    return NextResponse.json(
      { error: "No se pudo actualizar el portfolio." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const { id } = await params;
  const existing = await prisma.portfolio.findFirst({
    where: { id, userId: user.id },
    include: { photos: { select: { imageUrl: true, thumbUrl: true } } },
  });

  if (!existing) {
    return NextResponse.json(
      { error: "Portfolio no encontrado." },
      { status: 404 }
    );
  }

  await prisma.portfolio.delete({ where: { id: existing.id } });

  await Promise.all(
    existing.photos.flatMap((photo) => [
      deleteStoredImage(photo.imageUrl),
      deleteStoredImage(photo.thumbUrl),
    ])
  );

  return NextResponse.json({ ok: true });
}
