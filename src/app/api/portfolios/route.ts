import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/utils";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const portfolios = await prisma.portfolio.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
    include: {
      _count: { select: { photos: true } },
      photos: {
        orderBy: [{ y: "asc" }, { x: "asc" }],
        take: 4,
        select: { id: true, imageUrl: true, title: true },
      },
    },
  });

  return NextResponse.json({ portfolios });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const title = String(body.title || "").trim();
    const description = String(body.description || "").trim() || null;
    const isPublic = body.isPublic !== false;
    const theme = body.theme === "light" ? "light" : "dark";

    if (!title) {
      return NextResponse.json(
        { error: "El título del portfolio es obligatorio." },
        { status: 400 }
      );
    }

    const baseSlug = slugify(title) || "portfolio";
    let slug = baseSlug;
    let counter = 2;

    while (
      await prisma.portfolio.findUnique({
        where: { userId_slug: { userId: user.id, slug } },
      })
    ) {
      slug = `${baseSlug}-${counter}`;
      counter += 1;
    }

    const portfolio = await prisma.portfolio.create({
      data: {
        userId: user.id,
        title,
        slug,
        description,
        isPublic,
        theme,
      },
    });

    return NextResponse.json({ portfolio }, { status: 201 });
  } catch (error) {
    console.error("Create portfolio error:", error);
    return NextResponse.json(
      { error: "No se pudo crear el portfolio." },
      { status: 500 }
    );
  }
}
