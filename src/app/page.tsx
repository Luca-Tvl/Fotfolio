import Link from "next/link";
import { ArrowRight, Grid, Layers, Share2, Sparkles } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import {
  ExploreGallery,
  type ExplorePortfolioItem,
} from "@/components/ExploreGallery";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [user, rawPortfolios] = await Promise.all([
    getCurrentUser(),
    prisma.portfolio.findMany({
      where: { isPublic: true },
      orderBy: { updatedAt: "desc" },
      take: 30,
      include: {
        _count: { select: { photos: true } },
        photos: {
          orderBy: [{ y: "asc" }, { x: "asc" }],
          take: 4,
          select: { id: true, imageUrl: true, thumbUrl: true, title: true },
        },
        user: {
          select: {
            username: true,
            displayName: true,
            avatarUrl: true,
            location: true,
          },
        },
      },
    }),
  ]);

  const portfolios: ExplorePortfolioItem[] = rawPortfolios.map((p) => ({
    id: p.id,
    title: p.title,
    slug: p.slug,
    description: p.description,
    photoCount: p._count.photos,
    previewPhotos: p.photos,
    author: p.user,
  }));

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-zinc-900">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(251,191,36,0.10),_transparent_60%)]" />

        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/25 bg-amber-400/10 px-3.5 py-1 text-xs font-medium text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Portfolios fotográficos hechos a tu medida</span>
            </span>

            <h1 className="mt-6 font-serif text-4xl font-semibold tracking-tight text-white sm:text-6xl">
              Cada foto merece su propio{" "}
              <span className="italic text-amber-300">espacio y escala</span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-zinc-400 sm:text-lg">
              Subí tus series fotográficas, creá múltiples portfolios por
              temática y diseñá una grilla Bento libre donde vos decidís qué
              imagen ocupa toda la mirada y cómo te contactan tus clientes.
            </p>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
              {user ? (
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-7 py-3.5 text-sm font-semibold text-zinc-950 hover:bg-amber-300 transition shadow-lg shadow-amber-400/10"
                >
                  <span>Ir a mis portfolios</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-7 py-3.5 text-sm font-semibold text-zinc-950 hover:bg-amber-300 transition shadow-lg shadow-amber-400/10"
                >
                  <span>Armar mi portfolio gratis</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}

              <a
                href="#explorar"
                className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/70 px-7 py-3.5 text-sm font-medium text-zinc-200 hover:border-zinc-700 hover:bg-zinc-800 transition"
              >
                <span>Explorar galerías</span>
              </a>
            </div>
          </div>

          {/* 3 Feature Pillars */}
          <div className="mt-20 grid gap-6 sm:grid-cols-3">
            <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/35 p-6">
              <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400/15 text-amber-400">
                <Grid className="h-5 w-5" />
              </div>
              <h3 className="font-serif text-lg font-semibold text-white">
                Grilla Bento personalizable
              </h3>
              <p className="mt-1.5 text-sm text-zinc-400">
                Arrastrá cada fotografía a cualquier celda y redimensioná su
                ancho y alto libremente para crear ritmo visual.
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/35 p-6">
              <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400/15 text-amber-400">
                <Layers className="h-5 w-5" />
              </div>
              <h3 className="font-serif text-lg font-semibold text-white">
                Múltiples portfolios por autor
              </h3>
              <p className="mt-1.5 text-sm text-zinc-400">
                Separá tus proyectos de retratos, arquitectura, producto o
                viajes en galerías independientes con tema oscuro o claro.
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/35 p-6">
              <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400/15 text-amber-400">
                <Share2 className="h-5 w-5" />
              </div>
              <h3 className="font-serif text-lg font-semibold text-white">
                Perfil público y contacto directo
              </h3>
              <p className="mt-1.5 text-sm text-zinc-400">
                Compartí tu enlace `/u/tu-usuario` con email, WhatsApp, redes y
                sitio web listos para recibir consultas.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Public Explore Directory */}
      <ExploreGallery portfolios={portfolios} />
    </div>
  );
}
