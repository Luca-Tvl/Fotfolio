import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, Images, Pencil } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { AuthorContactCard } from "@/components/AuthorContactCard";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;

  const author = await prisma.user.findUnique({
    where: { username: username.toLowerCase() },
    select: {
      username: true,
      displayName: true,
      bio: true,
      avatarUrl: true,
      location: true,
      portfolios: {
        where: { isPublic: true },
        orderBy: { updatedAt: "desc" },
        take: 1,
        select: {
          photos: {
            orderBy: [{ y: "asc" }, { x: "asc" }],
            take: 1,
            select: { imageUrl: true, thumbUrl: true },
          },
        },
      },
    },
  });

  if (!author) {
    return {
      title: "Perfil no encontrado — Fotfolio",
      robots: { index: false, follow: false },
    };
  }

  const title = `${author.displayName} (@${author.username}) — Fotfolio`;
  const description =
    author.bio ||
    `Portfolios fotográficos de ${author.displayName}${
      author.location ? ` · ${author.location}` : ""
    } en Fotfolio.`;

  const fallbackPhoto = author.portfolios[0]?.photos[0];
  const previewImage =
    author.avatarUrl || fallbackPhoto?.thumbUrl || fallbackPhoto?.imageUrl;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "profile",
      url: `/u/${author.username}`,
      images: previewImage ? [{ url: previewImage }] : undefined,
    },
    twitter: {
      card: previewImage ? "summary_large_image" : "summary",
      title,
      description,
      images: previewImage ? [previewImage] : undefined,
    },
  };
}

export default async function PublicAuthorProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;

  const author = await prisma.user.findUnique({
    where: { username: username.toLowerCase() },
    include: {
      portfolios: {
        where: { isPublic: true },
        orderBy: { updatedAt: "desc" },
        include: {
          _count: { select: { photos: true } },
          photos: {
            orderBy: [{ y: "asc" }, { x: "asc" }],
            take: 4,
            select: { id: true, imageUrl: true, thumbUrl: true, title: true },
          },
        },
      },
    },
  });

  if (!author) {
    notFound();
  }

  const currentUser = await getCurrentUser();
  const isOwner = currentUser?.id === author.id;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {isOwner && (
        <div className="mb-6 flex items-center justify-between rounded-2xl border border-amber-400/25 bg-amber-400/10 px-4 py-2.5 text-xs text-amber-200">
          <span>Estás viendo tu perfil público tal como lo ven los demás.</span>
          <Link
            href="/dashboard/profile"
            className="inline-flex items-center gap-1.5 font-semibold text-amber-300 hover:underline"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Editar datos de contacto</span>
          </Link>
        </div>
      )}

      <AuthorContactCard author={author} theme="dark" />

      <div className="mt-12">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
            Portfolios publicados
          </h2>
          <span className="shrink-0 whitespace-nowrap text-sm text-zinc-400">
            {author.portfolios.length}{" "}
            {author.portfolios.length === 1 ? "colección" : "colecciones"}
          </span>
        </div>

        {author.portfolios.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-zinc-800 py-20 text-center text-sm text-zinc-500">
            {author.displayName} todavía no publicó ningún portfolio.
          </div>
        ) : (
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {author.portfolios.map((portfolio) => (
              <Link
                key={portfolio.id}
                href={`/u/${author.username}/${portfolio.slug}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-800/90 bg-zinc-900/40 hover:border-amber-400/50 transition"
              >
                <div className="relative aspect-[16/11] w-full overflow-hidden bg-zinc-950">
                  {portfolio.photos.length === 0 ? (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-zinc-600">
                      <Images className="h-8 w-8" />
                      <span className="text-xs">Sin fotos</span>
                    </div>
                  ) : portfolio.photos.length === 1 ? (
                    <img
                      src={portfolio.photos[0].thumbUrl || portfolio.photos[0].imageUrl}
                      alt={portfolio.title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="grid h-full w-full grid-cols-2 gap-0.5 bg-zinc-900">
                      {portfolio.photos.slice(0, 4).map((photo) => (
                        <img
                          key={photo.id}
                          src={photo.thumbUrl || photo.imageUrl}
                          alt={photo.title || portfolio.title}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                        />
                      ))}
                    </div>
                  )}

                  <div className="absolute bottom-3 right-3 rounded-full bg-zinc-950/80 px-2.5 py-0.5 text-xs text-zinc-200 backdrop-blur">
                    {portfolio._count.photos}{" "}
                    {portfolio._count.photos === 1 ? "foto" : "fotos"}
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-serif text-xl font-semibold text-white group-hover:text-amber-300 transition">
                        {portfolio.title}
                      </h3>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-zinc-500 group-hover:text-amber-400 transition" />
                    </div>
                    {portfolio.description && (
                      <p className="mt-1.5 line-clamp-2 text-sm text-zinc-400">
                        {portfolio.description}
                      </p>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
