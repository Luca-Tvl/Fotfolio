"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Loader2, ZoomIn, ZoomOut, X, Check } from "lucide-react";

interface AvatarCropModalProps {
  imageSrc: string;
  onClose: () => void;
  onConfirm: (croppedFile: File) => Promise<void>;
  onSelectNewFile?: (file: File) => void;
}

const PREVIEW_SIZE = 240;
const OUTPUT_SIZE = 512;

export function AvatarCropModal({
  imageSrc,
  onClose,
  onConfirm,
  onSelectNewFile,
}: AvatarCropModalProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [naturalSize, setNaturalSize] = useState<{
    w: number;
    h: number;
  } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    startX: number;
    startY: number;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setError(null);
  }, [imageSrc]);

  // Base scale so the shortest side fills the preview circle at zoom = 1
  const baseScale = naturalSize
    ? Math.max(PREVIEW_SIZE / naturalSize.w, PREVIEW_SIZE / naturalSize.h)
    : 1;
  const currentScale = baseScale * zoom;

  function clampOffset(nextX: number, nextY: number, scale: number) {
    if (!naturalSize) return { x: 0, y: 0 };
    const renderedW = naturalSize.w * scale;
    const renderedH = naturalSize.h * scale;
    const maxOffsetX = Math.max(0, (renderedW - PREVIEW_SIZE) / 2);
    const maxOffsetY = Math.max(0, (renderedH - PREVIEW_SIZE) / 2);
    return {
      x: Math.max(-maxOffsetX, Math.min(maxOffsetX, nextX)),
      y: Math.max(-maxOffsetY, Math.min(maxOffsetY, nextY)),
    };
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      startX: offset.x,
      startY: offset.y,
    };
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.pointerX;
    const dy = e.clientY - dragStartRef.current.pointerY;
    setOffset(
      clampOffset(
        dragStartRef.current.startX + dx,
        dragStartRef.current.startY + dy,
        currentScale
      )
    );
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (dragging) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      setDragging(false);
      dragStartRef.current = null;
    }
  }

  function handleZoomChange(nextZoom: number) {
    const nextScale = baseScale * nextZoom;
    setZoom(nextZoom);
    setOffset((prev) => clampOffset(prev.x, prev.y, nextScale));
  }

  async function handleConfirm() {
    if (!imgRef.current || !naturalSize) return;
    setSaving(true);
    setError(null);

    try {
      const canvas = document.createElement("canvas");
      canvas.width = OUTPUT_SIZE;
      canvas.height = OUTPUT_SIZE;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("No se pudo inicializar el lienzo de recorte.");
      }

      const ratio = OUTPUT_SIZE / PREVIEW_SIZE;
      const drawW = naturalSize.w * currentScale * ratio;
      const drawH = naturalSize.h * currentScale * ratio;
      const drawX = OUTPUT_SIZE / 2 + offset.x * ratio - drawW / 2;
      const drawY = OUTPUT_SIZE / 2 + offset.y * ratio - drawH / 2;

      ctx.drawImage(imgRef.current, drawX, drawY, drawW, drawH);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/jpeg", 0.92)
      );

      if (!blob) {
        throw new Error("No se pudo generar la imagen recortada.");
      }

      const croppedFile = new File([blob], "avatar.jpg", {
        type: "image/jpeg",
      });
      await onConfirm(croppedFile);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo procesar la foto seleccionada."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-900 p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="font-serif text-lg font-semibold text-white">
              Ajustar foto de perfil
            </h3>
            <p className="text-xs text-zinc-400">
              Arrastrá la imagen y ajustá el zoom para encuadrarla.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div className="mb-3 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </div>
        )}

        {/* Circular Crop Viewport */}
        <div className="flex justify-center">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ width: PREVIEW_SIZE, height: PREVIEW_SIZE }}
            className="relative touch-none overflow-hidden rounded-full border-2 border-amber-400/70 bg-zinc-950 cursor-grab active:cursor-grabbing select-none shadow-inner"
          >
            <img
              ref={imgRef}
              src={imageSrc}
              alt="Vista previa de avatar"
              crossOrigin="anonymous"
              draggable={false}
              onLoad={(e) => {
                const img = e.currentTarget;
                setNaturalSize({
                  w: img.naturalWidth || 512,
                  h: img.naturalHeight || 512,
                });
              }}
              onError={() =>
                setError(
                  "No se pudo cargar esta imagen para editar. Probá seleccionando un archivo nuevo."
                )
              }
              style={{
                width: naturalSize ? naturalSize.w * currentScale : "auto",
                height: naturalSize ? naturalSize.h * currentScale : "auto",
                maxWidth: "none",
                maxHeight: "none",
                transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
              }}
              className="pointer-events-none absolute left-1/2 top-1/2"
            />
          </div>
        </div>

        {/* Zoom Slider */}
        <div className="mt-5 flex items-center gap-3">
          <ZoomOut className="h-4 w-4 shrink-0 text-zinc-400" />
          <input
            type="range"
            min={1}
            max={3}
            step={0.05}
            value={zoom}
            onChange={(e) => handleZoomChange(Number(e.target.value))}
            aria-label="Zoom de la foto de perfil"
            className="w-full accent-amber-400"
          />
          <ZoomIn className="h-4 w-4 shrink-0 text-zinc-400" />
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5">
          {onSelectNewFile ? (
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800 transition">
              <Camera className="h-3.5 w-3.5 text-amber-400" />
              <span>Cambiar foto</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) onSelectNewFile(file);
                }}
                className="hidden"
              />
            </label>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl px-3.5 py-2 text-xs font-medium text-zinc-400 hover:text-white"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={saving || !naturalSize}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-300 disabled:opacity-60 transition"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check className="h-3.5 w-3.5" />
              )}
              <span>{saving ? "Guardando..." : "Aplicar y guardar"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
