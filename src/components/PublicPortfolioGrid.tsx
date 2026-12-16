"use client";

import { useEffect, useState } from "react";
import ReactGridLayout, { type Layout } from "react-grid-layout";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { useContainerWidth } from "@/hooks/useContainerWidth";

export interface PublicPhoto {
  id: string;
  imageUrl: string;
  thumbUrl?: string | null;
  title: string | null;
  caption: string | null;
  objectFit: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export function PublicPortfolioGrid({
  photos,
  cols = 12,
  maxWidth = 1200,
  gap,
  rowHeight,
  compactVertical,
  theme,
}: {
  photos: PublicPhoto[];
  cols?: number;
  maxWidth?: number;
  gap: number;
  rowHeight: number;
  compactVertical: boolean;
  theme: "dark" | "light";
}) {
  const { containerRef, width, mounted } = useContainerWidth(
    maxWidth > 0 ? maxWidth : 1200
  );
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  const isLight = theme === "light";

  useEffect(() => {
    const checkViewport = () => {
      setIsMobile(window.innerWidth < 640);
    };
    checkViewport();
    window.addEventListener("resize", checkViewport);
    return () => window.removeEventListener("resize", checkViewport);
  }, []);

  useEffect(() => {
    if (lightboxIndex === null) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setLightboxIndex(null);
      } else if (e.key === "ArrowRight") {
        setLightboxIndex((idx) =>
          idx === null ? null : (idx + 1) % photos.length
        );
      } else if (e.key === "ArrowLeft") {
        setLightboxIndex((idx) =>
          idx === null ? null : (idx - 1 + photos.length) % photos.length
        );
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxIndex, photos.length]);

  const layout: Layout[] = photos.map((p) => ({
    i: p.id,
    x: p.x,
    y: p.y,
    w: p.w,
    h: p.h,
    static: true,
  }));

  const effectiveRowHeight = Math.max(
    36,
    Math.round(rowHeight * (width / 1200))
  );

  const activePhoto =
    lightboxIndex !== null ? photos[lightboxIndex] ?? null : null;

  return (
    <div
      ref={containerRef}
      style={{ maxWidth: maxWidth > 0 ? `${maxWidth}px` : "100%" }}
      className="mx-auto w-full"
    >
      {photos.length === 0 ? (
        <div
          className={`rounded-2xl border border-dashed py-20 text-center text-sm ${
            isLight
              ? "border-stone-300 text-stone-500"
              : "border-zinc-800 text-zinc-500"
          }`}
        >
          Este portfolio todavía no tiene fotos publicadas.
        </div>
      ) : !mounted ? (
        <div className="min-h-[400px]" />
      ) : isMobile ? (
        /* Responsive Mobile View preserving designed block proportions */
        <div className="flex flex-col" style={{ gap: `${Math.min(gap, 20)}px` }}>
          {photos.map((photo, index) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setLightboxIndex(index)}
              style={{ aspectRatio: `${photo.w} / ${photo.h}` }}
              className={`group relative w-full overflow-hidden rounded-xl text-left ${
                isLight ? "bg-stone-200" : "bg-zinc-900"
              }`}
            >
              <img
                src={photo.thumbUrl || photo.imageUrl}
                alt={photo.title || "Fotografía"}
                className={`h-full w-full ${
                  photo.objectFit === "contain"
                    ? "object-contain p-2"
                    : "object-cover"
                }`}
              />
              {photo.title && (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-3 pt-8">
                  <p className="text-xs font-medium text-white">{photo.title}</p>
                </div>
              )}
            </button>
          ))}
        </div>
      ) : (
        /* Desktop / Tablet Exact Bento Grid Layout */
        <ReactGridLayout
          className="layout"
          layout={layout}
          cols={cols}
          rowHeight={effectiveRowHeight}
          width={width}
          margin={[gap, gap]}
          containerPadding={[0, 0]}
          compactType={compactVertical ? "vertical" : null}
          isDraggable={false}
          isResizable={false}
        >
          {photos.map((photo, index) => (
            <div
              key={photo.id}
              onClick={() => setLightboxIndex(index)}
              className={`group relative cursor-pointer overflow-hidden rounded-xl ${
                isLight ? "bg-stone-200/70" : "bg-zinc-900/70"
              }`}
            >
              <img
                src={photo.thumbUrl || photo.imageUrl}
                alt={photo.title || "Fotografía"}
                className={`h-full w-full transition duration-500 group-hover:scale-[1.02] ${
                  photo.objectFit === "contain"
                    ? "object-contain p-2"
                    : "object-cover"
                }`}
              />

              <div className="pointer-events-none absolute right-3 top-3 rounded-full bg-black/60 p-2 text-white opacity-0 group-hover:opacity-100 transition backdrop-blur-sm">
                <Expand className="h-3.5 w-3.5" />
              </div>

              {(photo.title || photo.caption) && (
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-4 pt-10 opacity-0 group-hover:opacity-100 transition">
                  {photo.title && (
                    <p className="text-sm font-medium text-white">
                      {photo.title}
                    </p>
                  )}
                  {photo.caption && (
                    <p className="mt-0.5 line-clamp-2 text-xs text-zinc-300">
                      {photo.caption}
                    </p>
                  )}
                </div>
              )}
            </div>
          ))}
        </ReactGridLayout>
      )}

      {/* Fullscreen Lightbox Modal */}
      {activePhoto && lightboxIndex !== null && (
        <div
          onClick={() => setLightboxIndex(null)}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/95 p-4 backdrop-blur-md"
        >
          {/* Top Bar */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute inset-x-0 top-0 flex items-center justify-between px-6 py-4 text-zinc-300"
          >
            <span className="text-xs font-mono">
              {lightboxIndex + 1} / {photos.length}
            </span>
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              className="rounded-full bg-white/10 p-2 text-white hover:bg-white/20 transition"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Navigation Prev */}
          {photos.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIndex(
                  (lightboxIndex - 1 + photos.length) % photos.length
                );
              }}
              aria-label="Foto anterior"
              className="absolute bottom-5 left-5 sm:bottom-auto sm:left-6 sm:top-1/2 sm:-translate-y-1/2 z-10 rounded-full bg-white/15 p-2.5 sm:p-3 text-white hover:bg-white/25 backdrop-blur-sm transition"
            >
              <ChevronLeft className="h-5 w-5 sm:h-6 sm:w-6" />
            </button>
          )}

          {/* Main Image */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[78vh] sm:max-h-[82vh] max-w-[94vw] sm:max-w-[90vw] flex-col items-center"
          >
            <img
              src={activePhoto.imageUrl}
              alt={activePhoto.title || "Fotografía ampliada"}
              className="max-h-[65vh] sm:max-h-[75vh] max-w-full rounded-lg object-contain shadow-2xl"
            />
            {(activePhoto.title || activePhoto.caption) && (
              <div className="mt-3 sm:mt-4 max-w-2xl px-2 text-center">
                {activePhoto.title && (
                  <h3 className="font-serif text-base sm:text-lg font-medium text-white">
                    {activePhoto.title}
                  </h3>
                )}
                {activePhoto.caption && (
                  <p className="mt-1 text-xs sm:text-sm text-zinc-400">
                    {activePhoto.caption}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Navigation Next */}
          {photos.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIndex((lightboxIndex + 1) % photos.length);
              }}
              aria-label="Foto siguiente"
              className="absolute bottom-5 right-5 sm:bottom-auto sm:right-6 sm:top-1/2 sm:-translate-y-1/2 z-10 rounded-full bg-white/15 p-2.5 sm:p-3 text-white hover:bg-white/25 backdrop-blur-sm transition"
            >
              <ChevronRight className="h-5 w-5 sm:h-6 sm:w-6" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
