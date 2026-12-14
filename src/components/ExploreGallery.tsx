"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Images, MapPin, Search } from "lucide-react";

export interface ExplorePortfolioItem {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  photoCount: number;
  previewPhotos: Array<{
    id: string;
    imageUrl: string;
    thumbUrl?: string | null;
    title: string | null;
  }>;
  author: {
    username: string;
    displayName: string;
    avatarUrl: string | null;
    location: string | null;
  };
}

export function ExploreGallery({
  portfolios,
}: {
  portfolios: ExplorePortfolioItem[];
}) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return portfolios;
    return portfolios.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        (p.description && p.description.toLowerCase().includes(q)) ||
        p.author.displayName.toLowerCase().includes(q) ||
        p.author.username.toLowerCase().includes(q) ||
        (p.author.location && p.author.location.toLowerCase().includes(q))
    );
  }, [portfolios, query]);

  return (
    <section id="explorar" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mb-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-400">
            Comunidad Fotfolio
          </p>
          <h2 className="mt-1 font-serif text-3xl sm:text-4xl font-semibold text-white">
            Explorar portfolios públicos
          </h2>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar fotógrafo, ciudad o serie..."
            className="w-full rounded-full border border-zinc-800 bg-zinc-900/80 py-2.5 pl-10 pr-4 text-sm text-zinc-100 placeholder-zinc-500 focus:border-amber-400 focus:outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-zinc-800 bg-zinc-900/30 py-20 text-center">
          <p className="text-sm text-zinc-400">
            {query
              ? `No se encontraron portfolios para "${query}".`
              : "Todavía no hay portfolios públicos publicados. ¡Sé el primero en crear uno!"}
          </p>
        </div>
      ) : (
        <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-800/90 bg-zinc-900/40 hover:border-zinc-700 transition"
            >
              {/* Portfolio Mosaic Link */}
              <Link
                href={`/u/${item.author.username}/${item.slug}`}
                className="relative aspect-[16/11] w-full overflow-hidden bg-zinc-950"
              >
                {item.previewPhotos.length === 0 ? (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-zinc-600">
                    <Images className="h-8 w-8" />
                    <span className="text-xs">Sin fotos</span>
                  </div>
                ) : item.previewPhotos.length === 1 ? (
                  <img
                    src={
                      item.previewPhotos[0].thumbUrl ||
                      item.previewPhotos[0].imageUrl
                    }
                    alt={item.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="grid h-full w-full grid-cols-2 gap-0.5 bg-zinc-900">
                    {item.previewPhotos.slice(0, 4).map((photo) => (
                      <img
                        key={photo.id}
                        src={photo.thumbUrl || photo.imageUrl}
                        alt={photo.title || item.title}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                      />
                    ))}
                  </div>
                )}

                <div className="absolute bottom-3 right-3 rounded-full bg-zinc-950/80 px-2.5 py-0.5 text-xs text-zinc-200 backdrop-blur">
                  {item.photoCount} {item.photoCount === 1 ? "foto" : "fotos"}
                </div>
              </Link>

              {/* Card Body */}
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <Link
                    href={`/u/${item.author.username}/${item.slug}`}
                    className="flex items-start justify-between gap-2"
                  >
                    <h3 className="font-serif text-xl font-semibold text-white group-hover:text-amber-300 transition">
                      {item.title}
                    </h3>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-zinc-500 group-hover:text-amber-400 transition" />
                  </Link>
                  {item.description && (
                    <p className="mt-1.5 line-clamp-2 text-sm text-zinc-400">
                      {item.description}
                    </p>
                  )}
                </div>

                {/* Author Footer */}
                <div className="mt-5 flex items-center justify-between gap-2 border-t border-zinc-800/80 pt-4">
                  <Link
                    href={`/u/${item.author.username}`}
                    className="flex min-w-0 items-center gap-2.5 hover:opacity-90"
                  >
                    {item.author.avatarUrl ? (
                      <img
                        src={item.author.avatarUrl}
                        alt={item.author.displayName}
                        className="h-7 w-7 shrink-0 rounded-full object-cover border border-zinc-700"
                      />
                    ) : (
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-400/15 text-xs font-serif font-semibold text-amber-400">
                        {item.author.displayName.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-zinc-200 hover:text-amber-300 transition">
                        {item.author.displayName}
                      </p>
                      {item.author.location && (
                        <p className="flex items-center gap-1 text-[11px] text-zinc-500">
                          <MapPin className="h-2.5 w-2.5 shrink-0" />
                          <span className="truncate">{item.author.location}</span>
                        </p>
                      )}
                    </div>
                  </Link>

                  <Link
                    href={`/u/${item.author.username}`}
                    className="shrink-0 text-[11px] font-medium text-zinc-400 hover:text-white transition"
                  >
                    @{item.author.username}
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
