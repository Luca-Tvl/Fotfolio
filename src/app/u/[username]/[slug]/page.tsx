import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Lock, Pencil } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { PublicPortfolioGrid } from "@/components/PublicPortfolioGrid";
import { AuthorContactCard } from "@/components/AuthorContactCard";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string; slug: string }>;
}): Promise<Metadata> {
  const { username, slug } = await params;

  const author = await prisma.user.findUnique({
    where: { username: username.toLowerCase() },
    select: { id: true, username: true, displayName: true, avatarUrl: true },
  });

  if (!author) {
    return {
      title: "Portfolio no encontrado — Fotfolio",
      robots: { index: false, follow: false },
    };
  }

  const portfolio = await prisma.portfolio.findUnique({
    where: {
      userId_slug: {
        userId: author.id,
        slug: slug.toLowerCase(),
      },
    },
    select: {
      title: true,
      slug: true,
      description: true,
      isPublic: true,
      photos: {
        orderBy: [
          { isCover: "desc" },
          { y: "asc" },
          { x: "asc" },
          { createdAt: "asc" },
        ],
        take: 1,
        select: { imageUrl: true, thumbUrl: true },
      },
    },
  });

  if (!portfolio || !portfolio.isPublic) {
    return {
      title: "Portfolio — Fotfolio",
      robots: { index: false, follow: false },
    };
  }

  const title = `${portfolio.title} · ${author.displayName} — Fotfolio`;
  const description =
    portfolio.description ||
    `Portfolio fotográfico "${portfolio.title}" de ${author.displayName} en Fotfolio.`;
  const coverImage =
    portfolio.photos[0]?.thumbUrl ||
    portfolio.photos[0]?.imageUrl ||
    author.avatarUrl;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
      url: `/u/${author.username}/${portfolio.slug}`,
      images: coverImage ? [{ url: coverImage }] : undefined,
    },
    twitter: {
      card: coverImage ? "summary_large_image" : "summary",
      title,
      description,
      images: coverImage ? [coverImage] : undefined,
    },
  };
}

export default async function PublicPortfolioPage({
  params,
}: {
  params: Promise<{ username: string; slug: string }>;
}) {
  const { username, slug } = await params;

  const author = await prisma.user.findUnique({
    where: { username: username.toLowerCase() },
  });

  if (!author) {
    notFound();
  }

  const portfolio = await prisma.portfolio.findUnique({
    where: {
      userId_slug: {
        userId: author.id,
        slug: slug.toLowerCase(),
      },
    },
    include: {
      photos: {
        orderBy: [{ y: "asc" }, { x: "asc" }, { createdAt: "asc" }],
      },
    },
  });

  if (!portfolio) {
    notFound();
  }

  const currentUser = await getCurrentUser();
  const isOwner = currentUser?.id === author.id;

  if (!portfolio.isPublic && !isOwner) {
    notFound();
  }

  const theme = portfolio.theme === "light" ? "light" : "dark";
  const isLight = theme === "light";

  return (
    <div
      className={`min-h-[calc(100vh-4rem)] transition-colors ${
        isLight ? "bg-stone-50 text-stone-900" : "bg-zinc-950 text-zinc-100"
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Owner preview / private notice */}
        {isOwner && (
          <div
            className={`mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs ${
              isLight
                ? "border-amber-300 bg-amber-50 text-amber-900"
                : "border-amber-400/25 bg-amber-400/10 text-amber-200"
            }`}
          >
            <div className="flex items-center gap-2">
              {!portfolio.isPublic && <Lock className="h-4 w-4" />}
              <span>
                {portfolio.isPublic
                  ? "Este es tu portfolio público."
                  : "Vista previa privada: este portfolio está en borrador y solo vos podés verlo."}
              </span>
            </div>
            <Link
              href={`/dashboard/portfolios/${portfolio.id}`}
              className="inline-flex items-center gap-1.5 font-semibold underline"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Abrir en el Editor de Grilla</span>
            </Link>
          </div>
        )}

        {/* Top navigation to Author Profile */}
        <div className="mb-8 flex items-center justify-between">
          <Link
            href={`/u/${author.username}`}
            className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
              isLight
                ? "border-stone-300 bg-white text-stone-700 hover:bg-stone-100"
                : "border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:bg-zinc-800 hover:text-white"
            }`}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Portfolios de {author.displayName}</span>
          </Link>
        </div>

        {/* Portfolio Editorial Header */}
        <header className="mb-12 text-center">
          <p
            className={`text-xs font-semibold uppercase tracking-[0.2em] ${
              isLight ? "text-amber-700" : "text-amber-400"
            }`}
          >
            {author.displayName}
          </p>
          <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-semibold tracking-tight">
            {portfolio.title}
          </h1>
          {portfolio.description && (
            <p
              className={`mx-auto mt-4 max-w-2xl text-base leading-relaxed ${
                isLight ? "text-stone-600" : "text-zinc-400"
              }`}
            >
              {portfolio.description}
            </p>
          )}
        </header>
      </div>

      {/* Custom Bento Photo Grid + Lightbox (respects custom maxWidth, including >1280px or 100%) */}
      <div className="mx-auto w-full px-4 sm:px-6 lg:px-8">
        <PublicPortfolioGrid
          photos={portfolio.photos}
          cols={portfolio.cols}
          maxWidth={portfolio.maxWidth}
          gap={portfolio.gap}
          rowHeight={portfolio.rowHeight}
          compactVertical={portfolio.compactVertical}
          theme={theme}
        />
      </div>

      {/* Bottom Contact Section */}
      <div className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
        <section className="mt-20 border-t border-current/10 pt-12">
          <p
            className={`mb-4 text-xs font-semibold uppercase tracking-widest ${
              isLight ? "text-stone-500" : "text-zinc-500"
            }`}
          >
            Sobre el autor y contacto
          </p>
          <AuthorContactCard
            author={author}
            theme={theme}
            showProfileLink={true}
          />
        </section>
      </div>
    </div>
  );
}
