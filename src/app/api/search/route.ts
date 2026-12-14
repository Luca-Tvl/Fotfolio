import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim();

  if (q.length < 1) {
    return NextResponse.json({ users: [], portfolios: [] });
  }

  try {
    const [users, portfolios] = await Promise.all([
      prisma.user.findMany({
        where: {
          OR: [
            { username: { contains: q, mode: "insensitive" } },
            { displayName: { contains: q, mode: "insensitive" } },
          ],
        },
        take: 5,
        select: {
          id: true,
          username: true,
          displayName: true,
          avatarUrl: true,
          location: true,
          _count: {
            select: {
              portfolios: { where: { isPublic: true } },
            },
          },
        },
      }),
      prisma.portfolio.findMany({
        where: {
          isPublic: true,
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { description: { contains: q, mode: "insensitive" } },
            {
              user: {
                OR: [
                  { username: { contains: q, mode: "insensitive" } },
                  { displayName: { contains: q, mode: "insensitive" } },
                ],
              },
            },
          ],
        },
        take: 6,
        orderBy: { updatedAt: "desc" },
        select: {
          id: true,
          title: true,
          slug: true,
          user: {
            select: {
              username: true,
              displayName: true,
            },
          },
          photos: {
            orderBy: [{ y: "asc" }, { x: "asc" }],
            take: 1,
            select: {
              imageUrl: true,
              thumbUrl: true,
            },
          },
          _count: {
            select: { photos: true },
          },
        },
      }),
    ]);

    return NextResponse.json({ users, portfolios });
  } catch (error) {
    console.error("Search error:", error);
    return NextResponse.json(
      { error: "No se pudo realizar la búsqueda." },
      { status: 500 }
    );
  }
}
