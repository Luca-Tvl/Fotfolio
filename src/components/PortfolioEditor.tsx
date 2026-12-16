"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ReactGridLayout, { type Layout } from "react-grid-layout";
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Eye,
  Globe,
  Grid,
  ImagePlus,
  Loader2,
  Lock,
  Maximize2,
  Minimize2,
  Pencil,
  Plus,
  Save,
  Settings2,
  SlidersHorizontal,
  Star,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { useContainerWidth } from "@/hooks/useContainerWidth";
import { prepareImageForUpload } from "@/lib/imageCompression";

export interface EditorPhoto {
  id: string;
  imageUrl: string;
  thumbUrl?: string | null;
  title: string | null;
  caption: string | null;
  isCover?: boolean;
  objectFit: string;
  naturalWidth: number;
  naturalHeight: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface EditorPortfolio {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  isPublic: boolean;
  theme: string;
  cols: number;
  maxWidth: number;
  gap: number;
  rowHeight: number;
  compactVertical: boolean;
  photos: EditorPhoto[];
}

export function PortfolioEditor({
  initialPortfolio,
  username,
  autoCompress = false,
}: {
  initialPortfolio: EditorPortfolio;
  username: string;
  autoCompress?: boolean;
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { containerRef: outerRef, width: outerWidth, mounted } =
    useContainerWidth(1200);

  // Portfolio settings state
  const [title, setTitle] = useState(initialPortfolio.title);
  const [slug, setSlug] = useState(initialPortfolio.slug);
  const [description, setDescription] = useState(
    initialPortfolio.description || ""
  );
  const [isPublic, setIsPublic] = useState(initialPortfolio.isPublic);
  const [theme, setTheme] = useState<"dark" | "light">(
    initialPortfolio.theme === "light" ? "light" : "dark"
  );
  const [cols, setCols] = useState<number>(initialPortfolio.cols ?? 12);
  const [togglingVisibility, setTogglingVisibility] = useState(false);
  const [maxWidth, setMaxWidth] = useState<number>(
    initialPortfolio.maxWidth ?? 1200
  );
  const [gap, setGap] = useState(initialPortfolio.gap);
  const [rowHeight, setRowHeight] = useState(initialPortfolio.rowHeight);
  const [compactVertical, setCompactVertical] = useState(
    initialPortfolio.compactVertical
  );

  // Photos & Grid state
  const [photos, setPhotos] = useState<EditorPhoto[]>(initialPortfolio.photos);
  const [showSettings, setShowSettings] = useState(false);
  const [showGuides, setShowGuides] = useState(true);
  const [isDirty, setIsDirty] = useState(false);

  // Upload & Save state
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{
    current: number;
    total: number;
    filename: string;
  } | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const dragCounterRef = useRef(0);
  const handleFilesUploadRef = useRef<(fileList: FileList | File[]) => void>(
    () => {}
  );
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Photo caption modal
  const [editingPhoto, setEditingPhoto] = useState<EditorPhoto | null>(null);
  const [photoTitleInput, setPhotoTitleInput] = useState("");
  const [photoCaptionInput, setPhotoCaptionInput] = useState("");
  const [savingPhotoMeta, setSavingPhotoMeta] = useState(false);

  // Multi-select delete mode
  const [deleteMode, setDeleteMode] = useState(false);
  const [selectedPhotoIds, setSelectedPhotoIds] = useState<string[]>([]);
  const [deletingSelected, setDeletingSelected] = useState(false);

  const publicPath = `/u/${username}/${slug}`;

  function copyPublicLink() {
    navigator.clipboard.writeText(`${window.location.origin}${publicPath}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleFilesUpload(fileList: FileList | File[]) {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    setUploading(true);
    setUploadProgress({
      current: 0,
      total: files.length,
      filename: "Validando y preparando imágenes...",
    });
    setError(null);

    try {
      // Save unsaved layout positions first so new photos append cleanly below
      if (isDirty) {
        await persistAll(true);
      }

      const prepared = await Promise.all(
        files.map((file) => prepareImageForUpload(file, autoCompress))
      );

      const CLOUDINARY_THRESHOLD_BYTES = 9.5 * 1024 * 1024;

      const signRes = await fetch("/api/cloudinary/sign", { method: "POST" });
      const signData = await signRes.json().catch(() => ({ direct: false }));
      const hasCloudinary = Boolean(signRes.ok && signData.direct);

      // Decide per-file destination: <= 9.5MB -> Cloudinary (if configured), > 9.5MB -> R2
      const r2Requests: Array<{ contentType: string; size: number }> = [];
      const routing = prepared.map((item) => {
        const origUseCloudinary =
          hasCloudinary && item.file.size <= CLOUDINARY_THRESHOLD_BYTES;
        const thumbUseCloudinary = hasCloudinary;

        let r2OrigIdx: number | null = null;
        if (!origUseCloudinary) {
          r2OrigIdx = r2Requests.length;
          r2Requests.push({
            contentType: item.file.type || "image/jpeg",
            size: item.file.size,
          });
        }

        let r2ThumbIdx: number | null = null;
        if (item.thumbFile && !thumbUseCloudinary) {
          r2ThumbIdx = r2Requests.length;
          r2Requests.push({
            contentType: item.thumbFile.type || "image/jpeg",
            size: item.thumbFile.size,
          });
        }

        return {
          origUseCloudinary,
          thumbUseCloudinary,
          r2OrigIdx,
          r2ThumbIdx,
        };
      });

      let r2Uploads: Array<{
        uploadUrl: string;
        publicUrl: string;
        contentType: string;
      }> | null = null;

      if (r2Requests.length > 0) {
        const r2SignRes = await fetch("/api/r2/presign", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ files: r2Requests }),
        });
        const r2SignData = await r2SignRes
          .json()
          .catch(() => ({ direct: false }));
        if (
          r2SignRes.ok &&
          r2SignData.direct &&
          Array.isArray(r2SignData.uploads)
        ) {
          r2Uploads = r2SignData.uploads;
        }
      }

      const uploadOneToCloudinary = async (targetFile: File) => {
        const cloudForm = new FormData();
        cloudForm.append("file", targetFile);
        cloudForm.append("api_key", signData.apiKey);
        cloudForm.append("timestamp", String(signData.timestamp));
        cloudForm.append("folder", signData.folder);
        cloudForm.append("signature", signData.signature);

        const cloudRes = await fetch(
          `https://api.cloudinary.com/v1_1/${signData.cloudName}/image/upload`,
          { method: "POST", body: cloudForm }
        );
        const cloudJson = await cloudRes.json().catch(() => ({}));
        if (!cloudRes.ok || !cloudJson.secure_url) {
          throw new Error(
            cloudJson?.error?.message ||
              `Error al subir "${targetFile.name}" a Cloudinary.`
          );
        }
        return String(cloudJson.secure_url);
      };

      const uploadOneToR2 = async (
        targetFile: File,
        target: { uploadUrl: string; publicUrl: string; contentType: string }
      ) => {
        const putRes = await fetch(target.uploadUrl, {
          method: "PUT",
          headers: {
            "Content-Type":
              target.contentType || targetFile.type || "image/jpeg",
          },
          body: targetFile,
        });
        if (!putRes.ok) {
          throw new Error(
            `Error al subir "${targetFile.name}" a Cloudflare R2 (${putRes.status}). Revisá los permisos CORS del bucket.`
          );
        }
        return target.publicUrl;
      };

      // If at least one cloud provider is available, upload directly from browser 1-by-1 so each photo appears as it finishes
      if (hasCloudinary || r2Uploads) {
        for (let i = 0; i < prepared.length; i++) {
          const { file, thumbFile, naturalWidth, naturalHeight } = prepared[i];
          const route = routing[i];

          setUploadProgress({
            current: i + 1,
            total: prepared.length,
            filename: file.name,
          });

          let imageUrl: string;
          try {
            if (route.origUseCloudinary) {
              imageUrl = await uploadOneToCloudinary(file);
            } else if (r2Uploads && route.r2OrigIdx !== null) {
              imageUrl = await uploadOneToR2(file, r2Uploads[route.r2OrigIdx]);
            } else if (hasCloudinary) {
              // R2 not configured: try Cloudinary (will show clear >10MB error if oversized)
              imageUrl = await uploadOneToCloudinary(file);
            } else {
              throw new Error("No hay almacenamiento en la nube configurado.");
            }
          } catch (uploadErr) {
            setError(
              uploadErr instanceof Error
                ? uploadErr.message
                : `Error al subir "${file.name}".`
            );
            return;
          }

          let thumbUrl: string | null = null;
          if (thumbFile) {
            try {
              if (route.thumbUseCloudinary) {
                thumbUrl = await uploadOneToCloudinary(thumbFile);
              } else if (r2Uploads && route.r2ThumbIdx !== null) {
                thumbUrl = await uploadOneToR2(
                  thumbFile,
                  r2Uploads[route.r2ThumbIdx]
                );
              }
            } catch {
              // Non-fatal: fallback to original imageUrl if thumbnail upload fails
              thumbUrl = null;
            }
          }

          const saveRes = await fetch(
            `/api/portfolios/${initialPortfolio.id}/photos`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                photos: [
                  {
                    imageUrl,
                    thumbUrl,
                    naturalWidth,
                    naturalHeight,
                  },
                ],
              }),
            }
          );

          const saveText = await saveRes.text();
          let saveData: { photos?: EditorPhoto[]; error?: string } = {};
          try {
            saveData = JSON.parse(saveText);
          } catch {
            saveData = { error: "Respuesta inválida del servidor al guardar." };
          }

          if (!saveRes.ok || !saveData.photos) {
            setError(
              saveData.error || "Error al guardar las fotos en el portfolio."
            );
            return;
          }

          setPhotos((prev) => [...prev, ...saveData.photos!]);
        }

        router.refresh();
        return;
      }

      // Fallback: local server upload (1-by-1 to avoid payload size spikes)
      for (let i = 0; i < prepared.length; i++) {
        const { file, thumbFile, naturalWidth, naturalHeight } = prepared[i];
        setUploadProgress({
          current: i + 1,
          total: prepared.length,
          filename: file.name,
        });
        const formData = new FormData();
        formData.append("files", file);
        if (thumbFile) {
          formData.append("thumb_0", thumbFile);
        }
        formData.append(
          "meta",
          JSON.stringify([{ naturalWidth, naturalHeight }])
        );

        const res = await fetch(
          `/api/portfolios/${initialPortfolio.id}/photos`,
          {
            method: "POST",
            body: formData,
          }
        );

        const text = await res.text();
        let data: { photos?: EditorPhoto[]; error?: string } = {};
        try {
          data = JSON.parse(text);
        } catch {
          data = {
            error:
              res.status === 413
                ? "La imagen supera el límite de tamaño del servidor (4.5 MB)."
                : "Error inesperado del servidor al subir la foto.",
          };
        }

        if (!res.ok || !data.photos) {
          setError(data.error || "Error al subir las fotos.");
          return;
        }

        setPhotos((prev) => [...prev, ...data.photos!]);
      }

      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Error de conexión al subir las imágenes."
      );
    } finally {
      setUploading(false);
      setUploadProgress(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  handleFilesUploadRef.current = handleFilesUpload;

  useEffect(() => {
    const hasFiles = (e: DragEvent) =>
      Boolean(e.dataTransfer?.types && e.dataTransfer.types.includes("Files"));

    const onDragEnter = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragCounterRef.current += 1;
      setDragActive(true);
    };

    const onDragOver = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
    };

    const onDragLeave = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      dragCounterRef.current = Math.max(0, dragCounterRef.current - 1);
      if (dragCounterRef.current === 0) {
        setDragActive(false);
      }
    };

    const onDrop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragCounterRef.current = 0;
      setDragActive(false);
      if (e.dataTransfer?.files?.length) {
        handleFilesUploadRef.current(e.dataTransfer.files);
      }
    };

    window.addEventListener("dragenter", onDragEnter);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("dragenter", onDragEnter);
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("drop", onDrop);
    };
  }, []);

  function syncLayoutToState(nextLayout: Layout[]) {
    const map = new Map(nextLayout.map((item) => [item.i, item]));
    setPhotos((prev) =>
      prev.map((photo) => {
        const l = map.get(photo.id);
        if (!l) return photo;
        return {
          ...photo,
          x: l.x,
          y: l.y,
          w: l.w,
          h: l.h,
        };
      })
    );
    setIsDirty(true);
  }

  function applyQuickPreset(photoId: string, w: number, h: number) {
    setPhotos((prev) =>
      prev.map((p) => {
        if (p.id !== photoId) return p;
        const clampedX = Math.min(p.x, cols - w);
        return { ...p, x: Math.max(0, clampedX), w, h };
      })
    );
    setIsDirty(true);
  }

  async function toggleCoverPhoto(photo: EditorPhoto) {
    const nextCover = !photo.isCover;
    const prevPhotos = photos;
    setPhotos((prev) =>
      prev.map((p) => ({
        ...p,
        isCover: p.id === photo.id ? nextCover : nextCover ? false : p.isCover,
      }))
    );

    const res = await fetch(
      `/api/portfolios/${initialPortfolio.id}/photos/${photo.id}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isCover: nextCover }),
      }
    );

    if (!res.ok) {
      setPhotos(prevPhotos);
      setError("No se pudo actualizar la foto principal para SEO.");
    } else {
      router.refresh();
    }
  }

  async function toggleObjectFit(photo: EditorPhoto) {
    const nextFit = photo.objectFit === "contain" ? "cover" : "contain";
    setPhotos((prev) =>
      prev.map((p) => (p.id === photo.id ? { ...p, objectFit: nextFit } : p))
    );

    await fetch(`/api/portfolios/${initialPortfolio.id}/photos/${photo.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ objectFit: nextFit }),
    });
  }

  function enterDeleteMode(photoId: string) {
    setDeleteMode(true);
    setSelectedPhotoIds([photoId]);
  }

  function toggleSelectPhoto(photoId: string) {
    setSelectedPhotoIds((prev) =>
      prev.includes(photoId)
        ? prev.filter((id) => id !== photoId)
        : [...prev, photoId]
    );
  }

  function exitDeleteMode() {
    setDeleteMode(false);
    setSelectedPhotoIds([]);
  }

  async function handleBulkDelete() {
    if (selectedPhotoIds.length === 0) return;

    setDeletingSelected(true);
    setError(null);
    const idsToDelete = [...selectedPhotoIds];

    try {
      const res = await fetch(
        `/api/portfolios/${initialPortfolio.id}/photos/bulk-delete`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ photoIds: idsToDelete }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "No se pudieron eliminar las fotos.");
        return;
      }

      const deletedSet = new Set<string>(data.deletedIds || idsToDelete);
      setPhotos((prev) => prev.filter((p) => !deletedSet.has(p.id)));
      exitDeleteMode();
      router.refresh();
    } catch {
      setError("Error de conexión al eliminar las fotos.");
    } finally {
      setDeletingSelected(false);
    }
  }

  function openPhotoMetaModal(photo: EditorPhoto) {
    setEditingPhoto(photo);
    setPhotoTitleInput(photo.title || "");
    setPhotoCaptionInput(photo.caption || "");
  }

  async function handleSavePhotoMeta(e: React.FormEvent) {
    e.preventDefault();
    if (!editingPhoto) return;

    setSavingPhotoMeta(true);
    try {
      const res = await fetch(
        `/api/portfolios/${initialPortfolio.id}/photos/${editingPhoto.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: photoTitleInput,
            caption: photoCaptionInput,
          }),
        }
      );
      const data = await res.json();
      if (res.ok) {
        setPhotos((prev) =>
          prev.map((p) =>
            p.id === editingPhoto.id
              ? {
                  ...p,
                  title: data.photo.title,
                  caption: data.photo.caption,
                }
              : p
          )
        );
        setEditingPhoto(null);
      }
    } finally {
      setSavingPhotoMeta(false);
    }
  }

  function addLeftColumn() {
    if (cols >= 24) return;
    setCols((c) => Math.min(24, c + 1));
    setPhotos((prev) => prev.map((p) => ({ ...p, x: p.x + 1 })));
    setIsDirty(true);
  }

  function addRightColumn() {
    if (cols >= 24) return;
    setCols((c) => Math.min(24, c + 1));
    setIsDirty(true);
  }

  function removeSideColumn() {
    if (cols <= 12) return;
    const nextCols = Math.max(12, cols - 1);
    setCols(nextCols);
    setPhotos((prev) =>
      prev.map((p) => {
        const nextW = Math.min(p.w, nextCols);
        const nextX = Math.max(0, Math.min(p.x, nextCols - nextW));
        return { ...p, x: nextX, w: nextW };
      })
    );
    setIsDirty(true);
  }

  async function handleToggleVisibility() {
    const nextPublic = !isPublic;
    setIsPublic(nextPublic);
    setTogglingVisibility(true);
    setError(null);
    try {
      const res = await fetch(`/api/portfolios/${initialPortfolio.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublic: nextPublic }),
      });
      if (!res.ok) {
        setIsPublic(!nextPublic);
        setError("No se pudo cambiar la visibilidad del portfolio.");
        return;
      }
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2000);
      router.refresh();
    } catch {
      setIsPublic(!nextPublic);
      setError("Error de conexión al cambiar visibilidad.");
    } finally {
      setTogglingVisibility(false);
    }
  }

  async function persistAll(silent = false) {
    setSaving(true);
    if (!silent) setError(null);

    try {
      const [settingsRes, layoutRes] = await Promise.all([
        fetch(`/api/portfolios/${initialPortfolio.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title,
            slug,
            description,
            isPublic,
            theme,
            cols,
            maxWidth,
            gap,
            rowHeight,
            compactVertical,
          }),
        }),
        fetch(`/api/portfolios/${initialPortfolio.id}/layout`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: photos.map((p) => ({
              id: p.id,
              x: p.x,
              y: p.y,
              w: p.w,
              h: p.h,
            })),
          }),
        }),
      ]);

      const settingsData = await settingsRes.json();
      if (!settingsRes.ok) {
        setError(settingsData.error || "Error al guardar la configuración.");
        return;
      }

      if (!layoutRes.ok) {
        setError("Error al guardar las posiciones de la grilla.");
        return;
      }

      setSlug(settingsData.portfolio.slug);
      setIsDirty(false);
      if (!silent) {
        setSavedNotice(true);
        setTimeout(() => setSavedNotice(false), 2500);
      }
      router.refresh();
    } catch {
      if (!silent) setError("Error de conexión al guardar.");
    } finally {
      setSaving(false);
    }
  }

  const layout: Layout[] = photos.map((p) => ({
    i: p.id,
    x: p.x,
    y: p.y,
    w: p.w,
    h: p.h,
    minW: 2,
    maxW: cols,
    minH: 2,
    maxH: 20,
  }));

  const showSideButtons =
    mounted &&
    outerWidth >= 560 &&
    !deleteMode &&
    photos.length > 0 &&
    cols < 24;
  const effectiveGap = outerWidth < 520 ? Math.min(gap, 8) : gap;
  const totalTracks = cols + (showSideButtons ? 2 : 0);
  const colWidth = Math.max(
    16,
    (outerWidth - effectiveGap * (totalTracks - 1)) / totalTracks
  );
  const gridWidth = showSideButtons
    ? Math.max(200, outerWidth - 2 * colWidth - 2 * effectiveGap)
    : outerWidth;
  const effectiveRowHeight = Math.max(
    40,
    Math.round(rowHeight * (gridWidth / 1200))
  );

  const isLight = theme === "light";

  return (
    <div className="min-h-screen pb-20">
      {/* Full-window Drag & Drop Upload Overlay */}
      {dragActive && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/80 p-6 backdrop-blur-sm">
          <div className="flex max-w-md flex-col items-center rounded-3xl border-2 border-dashed border-amber-400 bg-zinc-900/95 px-10 py-12 text-center shadow-2xl">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-400/20 text-amber-400">
              <UploadCloud className="h-8 w-8" />
            </div>
            <p className="font-serif text-2xl font-semibold text-white">
              Soltá tus fotos aquí
            </p>
            <p className="mt-2 text-sm text-zinc-400">
              Se subirán directamente a este portfolio y se ubicarán en la
              grilla.
            </p>
          </div>
        </div>
      )}

      {/* Top Editor Action Bar */}
      <div className="sm:sticky sm:top-16 z-30 border-b border-zinc-800 bg-zinc-950 shadow-md shadow-black/40">
        <div className="flex w-full flex-wrap items-center justify-between gap-2.5 px-3 py-3 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-2.5 sm:px-3 py-1.5 text-xs font-medium text-zinc-300 hover:bg-zinc-800 hover:text-white transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Portfolios</span>
            </Link>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5">
                <h1 className="truncate max-w-[160px] sm:max-w-xs font-serif text-base sm:text-lg font-semibold text-white">
                  {title}
                </h1>

                <button
                  type="button"
                  onClick={handleToggleVisibility}
                  disabled={togglingVisibility}
                  title={
                    isPublic
                      ? "Visible para cualquiera · Clic para pasar a Privado"
                      : "Solo visible para vos · Clic para hacer Público"
                  }
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                    isPublic
                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                      : "border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-amber-400/50 hover:text-white"
                  }`}
                >
                  {togglingVisibility ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : isPublic ? (
                    <Globe className="h-3 w-3" />
                  ) : (
                    <Lock className="h-3 w-3" />
                  )}
                  <span>{isPublic ? "Público" : "Privado"}</span>
                  <span className="hidden sm:inline text-[10px] opacity-70">
                    · cambiar
                  </span>
                </button>

                {isDirty && (
                  <span className="rounded-full bg-amber-400/15 border border-amber-400/30 px-2 py-0.5 text-[11px] font-medium text-amber-300">
                    Sin guardar
                  </span>
                )}
                {savedNotice && !isDirty && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-400">
                    <Check className="h-3 w-3" />
                    Guardado
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
              onChange={(e) => {
                if (e.target.files) handleFilesUpload(e.target.files);
              }}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-400/10 px-3 sm:px-3.5 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-400/20 disabled:opacity-60 transition"
            >
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ImagePlus className="h-4 w-4" />
              )}
              <span>
                {uploading
                  ? uploadProgress && uploadProgress.current > 0
                    ? `Subiendo ${uploadProgress.current}/${uploadProgress.total}`
                    : "Subiendo..."
                  : "Subir"}
                {!uploading && <span className="hidden sm:inline"> Fotos</span>}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowSettings((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 sm:px-3.5 py-2 text-xs font-medium transition ${
                showSettings
                  ? "border-amber-400 bg-zinc-800 text-white"
                  : "border-zinc-800 bg-zinc-900 text-zinc-200 hover:bg-zinc-800"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-amber-400" />
              <span>
                Diseño<span className="hidden sm:inline"> y Ajustes</span>
              </span>
            </button>

            {isPublic && (
              <>
                <button
                  type="button"
                  onClick={copyPublicLink}
                  title="Copiar enlace público"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-300 hover:text-white transition"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>

                <Link
                  href={publicPath}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800 transition"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Ver público</span>
                  <ExternalLink className="h-3 w-3 opacity-60" />
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={() => persistAll(false)}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-300 disabled:opacity-60 transition shadow-sm"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span>
                Guardar<span className="hidden sm:inline"> cambios</span>
              </span>
            </button>
          </div>
        </div>

        {/* Collapsible Design & Metadata Settings Drawer */}
        {showSettings && (
          <div className="max-h-[75vh] overflow-y-auto border-t border-zinc-800 bg-zinc-900/95">
            <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    Título del Portfolio
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      setIsDirty(true);
                    }}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    Enlace público (slug)
                  </label>
                  <div className="flex items-center rounded-xl border border-zinc-800 bg-zinc-950 focus-within:border-amber-400">
                    <span className="truncate max-w-[110px] pl-3 pr-1 text-xs text-zinc-500">
                      /u/{username}/
                    </span>
                    <input
                      type="text"
                      value={slug}
                      onChange={(e) => {
                        setSlug(e.target.value);
                        setIsDirty(true);
                      }}
                      className="min-w-0 w-full rounded-r-xl bg-transparent py-2 pr-3 text-sm text-zinc-100 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    Visibilidad y Tema
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsPublic((v) => !v);
                        setIsDirty(true);
                      }}
                      className={`rounded-xl border px-3 py-2 text-xs font-medium transition ${
                        isPublic
                          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                          : "border-zinc-700 bg-zinc-950 text-zinc-300"
                      }`}
                    >
                      {isPublic ? "Público" : "Borrador privado"}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setTheme((t) => (t === "dark" ? "light" : "dark"));
                        setIsDirty(true);
                      }}
                      className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-medium text-zinc-200 hover:border-amber-400/50 transition"
                    >
                      Tema: {theme === "dark" ? "Oscuro" : "Claro"}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    Modo de posicionamiento
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setCompactVertical((v) => !v);
                      setIsDirty(true);
                    }}
                    className="flex w-full items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 hover:border-zinc-700"
                  >
                    <span>
                      {compactVertical
                        ? "Auto-compactar hacia arriba"
                        : "Posición libre (permite huecos)"}
                    </span>
                    <Settings2 className="h-3.5 w-3.5 text-amber-400" />
                  </button>
                </div>

                <div className="md:col-span-2">
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    Descripción del portfolio
                  </label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => {
                      setDescription(e.target.value);
                      setIsDirty(true);
                    }}
                    placeholder="Breve texto introductorio que se verá en el encabezado público..."
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    <span>Ancho de la grilla</span>
                    <span className="text-amber-400">
                      {maxWidth === 0 ? "100% (Completo)" : `${maxWidth}px`}
                    </span>
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={600}
                      max={1800}
                      step={20}
                      value={maxWidth === 0 ? 1800 : maxWidth}
                      onChange={(e) => {
                        setMaxWidth(Number(e.target.value));
                        setIsDirty(true);
                      }}
                      className="w-full accent-amber-400"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setMaxWidth((w) => (w === 0 ? 1200 : 0));
                        setIsDirty(true);
                      }}
                      className={`shrink-0 rounded-lg border px-2 py-1 text-[10px] font-semibold transition ${
                        maxWidth === 0
                          ? "border-amber-400 bg-amber-400 text-zinc-950"
                          : "border-zinc-700 bg-zinc-950 text-zinc-300 hover:text-white"
                      }`}
                    >
                      100%
                    </button>
                  </div>
                </div>

                <div>
                  <label className="mb-1 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    <span>Espaciado entre fotos</span>
                    <span className="text-amber-400">{gap}px</span>
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={36}
                    step={4}
                    value={gap}
                    onChange={(e) => {
                      setGap(Number(e.target.value));
                      setIsDirty(true);
                    }}
                    className="w-full accent-amber-400"
                  />
                </div>

                <div>
                  <label className="mb-1 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    <span>Altura base de fila</span>
                    <span className="text-amber-400">{rowHeight}px</span>
                  </label>
                  <input
                    type="range"
                    min={60}
                    max={150}
                    step={10}
                    value={rowHeight}
                    onChange={(e) => {
                      setRowHeight(Number(e.target.value));
                      setIsDirty(true);
                    }}
                    className="w-full accent-amber-400"
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Main Editor Workspace */}
      <div className="mx-auto max-w-7xl px-3 pt-5 sm:px-6 sm:pt-6 lg:px-8">
        {error && (
          <div className="mb-6 flex items-center justify-between rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            <span>{error}</span>
            <button onClick={() => setError(null)}>
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {uploading && uploadProgress && (
          <div className="mb-6 rounded-2xl border border-amber-400/35 bg-amber-400/10 p-4">
            <div className="mb-2 flex items-center justify-between gap-3 text-xs sm:text-sm">
              <div className="flex min-w-0 items-center gap-2.5 text-amber-200">
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-amber-400" />
                <span className="truncate font-medium">
                  {uploadProgress.current > 0
                    ? `Subiendo foto ${uploadProgress.current} de ${uploadProgress.total}: ${uploadProgress.filename}`
                    : uploadProgress.filename}
                </span>
              </div>
              <span className="shrink-0 font-mono text-xs font-semibold text-amber-300">
                {uploadProgress.total > 0
                  ? `${Math.round((uploadProgress.current / uploadProgress.total) * 100)}%`
                  : "0%"}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-900">
              <div
                className="h-full rounded-full bg-amber-400 transition-all duration-300"
                style={{
                  width: `${
                    uploadProgress.total > 0
                      ? Math.max(
                          6,
                          Math.round(
                            (uploadProgress.current / uploadProgress.total) * 100
                          )
                        )
                      : 10
                  }%`,
                }}
              />
            </div>
          </div>
        )}

        {/* Instructions + Dropzone Bar */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            if (e.dataTransfer.files?.length) {
              handleFilesUpload(e.dataTransfer.files);
            }
          }}
          className={`mb-6 flex flex-col items-center justify-between gap-4 rounded-2xl border border-dashed p-5 transition sm:flex-row ${
            dragActive
              ? "border-amber-400 bg-amber-400/10"
              : "border-zinc-800 bg-zinc-900/40"
          }`}
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 text-amber-400">
              <UploadCloud className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-medium text-zinc-200">
                Arrastrá y soltá fotos acá, o usá el botón{" "}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-amber-400 underline hover:text-amber-300"
                >
                  seleccionar archivos
                </button>
              </p>
              <p className="text-xs text-zinc-400">
                Mové cada foto arrastrándola en la grilla y estirá su esquina
                inferior derecha (o usá los tamaños rápidos) para armar tu
                composición.
              </p>
            </div>
          </div>

          <div className="text-xs text-zinc-500 shrink-0">
            Grilla de {cols} columnas · {photos.length}{" "}
            {photos.length === 1 ? "foto" : "fotos"}
          </div>
        </div>

        {/* Quick Grid Width & Side Columns Control Bar */}
        <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mr-1">
                Ancho:
              </span>
              {[
                { label: "Angosta", value: 760 },
                { label: "Media", value: 980 },
                { label: "Estándar", value: 1200 },
                { label: "Amplia", value: 1480 },
                { label: "100%", value: 0 },
              ].map((preset) => {
                const active = maxWidth === preset.value;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setMaxWidth(preset.value);
                      setIsDirty(true);
                    }}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                      active
                        ? "bg-amber-400 text-zinc-950 font-semibold"
                        : "bg-zinc-950 text-zinc-300 border border-zinc-800 hover:border-zinc-700 hover:text-white"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div className="flex w-full sm:w-auto sm:min-w-[200px] items-center gap-3 flex-1 sm:flex-initial">
              <input
                type="range"
                min={600}
                max={1800}
                step={20}
                value={maxWidth === 0 ? 1800 : maxWidth}
                onChange={(e) => {
                  setMaxWidth(Number(e.target.value));
                  setIsDirty(true);
                }}
                aria-label="Ajustar ancho de grilla en píxeles"
                className="w-full sm:w-36 accent-amber-400"
              />
              <span className="w-16 text-right font-mono text-xs text-amber-400">
                {maxWidth === 0 ? "100%" : `${maxWidth}px`}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800/80 pt-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Columnas: <span className="text-amber-400">{cols}</span>
              </span>
              {cols < 24 && (
                <div className="flex sm:hidden items-center gap-1.5">
                  <button
                    type="button"
                    onClick={addLeftColumn}
                    className="rounded-lg border border-amber-400/40 bg-amber-400/10 px-2 py-1 text-xs font-medium text-amber-300"
                  >
                    + Izq
                  </button>
                  <button
                    type="button"
                    onClick={addRightColumn}
                    className="rounded-lg border border-amber-400/40 bg-amber-400/10 px-2 py-1 text-xs font-medium text-amber-300"
                  >
                    + Der
                  </button>
                </div>
              )}
              {cols > 12 && (
                <button
                  type="button"
                  onClick={removeSideColumn}
                  title="Quitar 1 columna"
                  className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-xs text-zinc-400 hover:border-zinc-700 hover:text-white transition"
                >
                  − Quitar columna
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuides((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-medium transition ${
                showGuides
                  ? "border-zinc-700 bg-zinc-800 text-zinc-100"
                  : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white"
              }`}
            >
              <Grid className="h-3.5 w-3.5" />
              <span>{showGuides ? "Ocultar guías" : "Mostrar guías"}</span>
            </button>
          </div>
        </div>

        {/* Multi-select Delete Mode Bar */}
        {deleteMode && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm">
            <div className="flex items-center gap-2.5 text-red-200">
              <Trash2 className="h-4 w-4 shrink-0 text-red-400" />
              <span>
                <strong>Modo eliminar:</strong>{" "}
                {selectedPhotoIds.length}{" "}
                {selectedPhotoIds.length === 1
                  ? "foto seleccionada"
                  : "fotos seleccionadas"}
                . Tocá las fotos que quieras sumar o quitar.
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setSelectedPhotoIds(
                    selectedPhotoIds.length === photos.length
                      ? []
                      : photos.map((p) => p.id)
                  )
                }
                className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800 transition"
              >
                {selectedPhotoIds.length === photos.length
                  ? "Deseleccionar todas"
                  : "Seleccionar todas"}
              </button>

              <button
                type="button"
                onClick={exitDeleteMode}
                disabled={deletingSelected}
                className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:bg-zinc-800 hover:text-white transition"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={handleBulkDelete}
                disabled={selectedPhotoIds.length === 0 || deletingSelected}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-50 transition"
              >
                {deletingSelected ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
                <span>
                  Eliminar ({selectedPhotoIds.length})
                </span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Live Themed Canvas Preview + Interactive Bento Grid (supports wider than max-w-7xl!) */}
      <div className="mx-auto w-full px-3 sm:px-6 lg:px-8">
        <div
          className={`mx-auto w-full rounded-2xl sm:rounded-3xl border p-3 sm:p-8 transition-colors ${
            isLight
              ? "border-stone-200 bg-stone-50 text-stone-900"
              : "border-zinc-800/80 bg-zinc-950 text-zinc-100"
          }`}
        >
          {/* Preview Header */}
          <div className="mb-8 text-center">
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold">
              {title}
            </h2>
            {description && (
              <p
                className={`mx-auto mt-2 max-w-2xl text-sm sm:text-base ${
                  isLight ? "text-stone-600" : "text-zinc-400"
                }`}
              >
                {description}
              </p>
            )}
          </div>

          <div
            ref={outerRef}
            style={{
              maxWidth: maxWidth > 0 ? `${maxWidth}px` : "100%",
              gap: `${effectiveGap}px`,
            }}
            className="mx-auto flex w-full items-stretch"
          >
            {showSideButtons && (
              <button
                type="button"
                onClick={addLeftColumn}
                style={{ width: `${colWidth}px` }}
                title="Agregar 1 columna a la izquierda"
                aria-label="Agregar 1 columna a la izquierda"
                className="group flex shrink-0 flex-col items-center justify-center rounded-xl border-2 border-dashed border-amber-400/60 bg-amber-400/10 text-amber-400 hover:border-amber-400 hover:bg-amber-400/20 transition"
              >
                <Plus className="h-5 w-5 transition group-hover:scale-110" />
              </button>
            )}

            <div
              style={{ width: mounted ? `${gridWidth}px` : "100%" }}
              className="relative shrink-0 min-h-[420px]"
            >
            {/* Dynamic column subtle visual guide */}
            {showGuides && photos.length > 0 && (
              <div
                className="pointer-events-none absolute inset-0 grid"
                style={{
                  gap: `${effectiveGap}px`,
                  gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                }}
              >
                {Array.from({ length: cols }).map((_, idx) => (
                  <div
                    key={idx}
                    className={`h-full rounded-lg border border-dashed ${
                      isLight
                        ? "border-stone-300/60 bg-stone-200/20"
                        : "border-zinc-800/60 bg-zinc-900/15"
                    }`}
                  />
                ))}
              </div>
            )}

            {photos.length === 0 ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed py-28 text-center transition ${
                  isLight
                    ? "border-stone-300 hover:border-amber-500 bg-stone-100/70"
                    : "border-zinc-800 hover:border-amber-400/60 bg-zinc-900/30"
                }`}
              >
                <ImagePlus className="mb-3 h-10 w-10 text-amber-400" />
                <p className="font-serif text-xl font-medium">
                  Tu lienzo está listo para tus primeras fotos
                </p>
                <p
                  className={`mt-1 text-sm ${
                    isLight ? "text-stone-500" : "text-zinc-400"
                  }`}
                >
                  Hacé clic o soltá varias imágenes a la vez (JPG, PNG, WEBP,
                  AVIF)
                </p>
              </div>
            ) : (
              mounted && (
                <div className="fotfolio-editor-grid relative z-10">
                  <ReactGridLayout
                    className="layout"
                    layout={layout}
                    cols={cols}
                    rowHeight={effectiveRowHeight}
                    width={gridWidth}
                    margin={[effectiveGap, effectiveGap]}
                    containerPadding={[0, 0]}
                    compactType={compactVertical ? "vertical" : null}
                    preventCollision={!compactVertical}
                    isDraggable={!deleteMode}
                    isResizable={!deleteMode}
                    draggableCancel=".no-drag"
                    onDragStop={(nextLayout) => syncLayoutToState(nextLayout)}
                    onResizeStop={(nextLayout) => syncLayoutToState(nextLayout)}
                  >
                    {photos.map((photo) => {
                      const isSelected =
                        deleteMode && selectedPhotoIds.includes(photo.id);
                      return (
                        <div
                          key={photo.id}
                          onClick={
                            deleteMode
                              ? () => toggleSelectPhoto(photo.id)
                              : undefined
                          }
                          className={`group relative overflow-hidden rounded-xl select-none shadow-sm transition ${
                            deleteMode
                              ? "cursor-pointer"
                              : "cursor-grab active:cursor-grabbing"
                          } ${isLight ? "bg-stone-200" : "bg-zinc-900"} ${
                            isSelected ? "ring-4 ring-red-500" : ""
                          }`}
                        >
                          <img
                            src={photo.thumbUrl || photo.imageUrl}
                            alt={photo.title || "Foto del portfolio"}
                            draggable={false}
                            className={`h-full w-full pointer-events-none transition duration-200 ${
                              photo.objectFit === "contain"
                                ? "object-contain p-2"
                                : "object-cover"
                            } ${isSelected ? "opacity-60" : ""}`}
                          />

                          {deleteMode && (
                            <div
                              className={`absolute left-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full border-2 shadow-md transition ${
                                isSelected
                                  ? "border-red-500 bg-red-600 text-white"
                                  : "border-white/80 bg-black/60 text-transparent"
                              }`}
                            >
                              <Check className="h-4 w-4 stroke-[3]" />
                            </div>
                          )}

                          {/* Dimensions badge / SEO cover badge top-left */}
                          {!deleteMode && (
                            <div className="pointer-events-none absolute left-2.5 top-2.5 flex items-center gap-1.5">
                              {photo.isCover && (
                                <span className="inline-flex items-center gap-1 rounded-md bg-amber-400 px-2 py-0.5 text-[10px] font-semibold text-zinc-950 shadow">
                                  <Star className="h-3 w-3 fill-zinc-950" />
                                  Portada SEO
                                </span>
                              )}
                              <span className="rounded-md bg-black/70 px-2 py-0.5 text-[11px] font-mono text-zinc-200 opacity-0 group-hover:opacity-100 transition backdrop-blur-sm">
                                {photo.w} × {photo.h}
                              </span>
                            </div>
                          )}

                          {/* Quick Controls top-right (.no-drag prevents drag start on buttons) */}
                          {!deleteMode && (
                            <div className="no-drag absolute right-2 top-2 sm:right-2.5 sm:top-2.5 flex flex-wrap items-center justify-end gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition">
                              <div className="hidden sm:flex items-center gap-0.5 rounded-lg bg-black/75 p-1 backdrop-blur-md border border-white/10">
                                <button
                                  type="button"
                                  onClick={() => applyQuickPreset(photo.id, 4, 4)}
                                  title="Cuadrada (4×4)"
                                  className="rounded px-1.5 py-0.5 text-[10px] font-medium text-zinc-200 hover:bg-white/20"
                                >
                                  1:1
                                </button>
                                <button
                                  type="button"
                                  onClick={() => applyQuickPreset(photo.id, 6, 4)}
                                  title="Horizontal media (6×4)"
                                  className="rounded px-1.5 py-0.5 text-[10px] font-medium text-zinc-200 hover:bg-white/20"
                                >
                                  6×4
                                </button>
                                <button
                                  type="button"
                                  onClick={() => applyQuickPreset(photo.id, 4, 6)}
                                  title="Vertical (4×6)"
                                  className="rounded px-1.5 py-0.5 text-[10px] font-medium text-zinc-200 hover:bg-white/20"
                                >
                                  4×6
                                </button>
                                <button
                                  type="button"
                                  onClick={() => applyQuickPreset(photo.id, 8, 6)}
                                  title="Destacada grande (8×6)"
                                  className="rounded px-1.5 py-0.5 text-[10px] font-medium text-zinc-200 hover:bg-white/20"
                                >
                                  8×6
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    applyQuickPreset(photo.id, 12, 6)
                                  }
                                  title="Ancho completo (12×6)"
                                  className="rounded px-1.5 py-0.5 text-[10px] font-medium text-zinc-200 hover:bg-white/20"
                                >
                                  12×6
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={() => toggleCoverPhoto(photo)}
                                title={
                                  photo.isCover
                                    ? "Quitar como foto principal para SEO"
                                    : "Elegir como foto principal para SEO"
                                }
                                className={`rounded-lg p-1.5 border backdrop-blur-md transition ${
                                  photo.isCover
                                    ? "border-amber-400 bg-amber-400 text-zinc-950"
                                    : "border-white/10 bg-black/75 text-zinc-200 hover:bg-black hover:text-amber-300"
                                }`}
                              >
                                <Star
                                  className={`h-3.5 w-3.5 ${
                                    photo.isCover ? "fill-zinc-950" : ""
                                  }`}
                                />
                              </button>

                              <button
                                type="button"
                                onClick={() => toggleObjectFit(photo)}
                                title={
                                  photo.objectFit === "contain"
                                    ? "Cambiar a Llenar bloque (Cover)"
                                    : "Cambiar a Mostrar entera (Contain)"
                                }
                                className="rounded-lg bg-black/75 p-1.5 text-zinc-200 hover:bg-black hover:text-amber-300 border border-white/10 backdrop-blur-md"
                              >
                                {photo.objectFit === "contain" ? (
                                  <Maximize2 className="h-3.5 w-3.5" />
                                ) : (
                                  <Minimize2 className="h-3.5 w-3.5" />
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => openPhotoMetaModal(photo)}
                                title="Editar título y pie de foto"
                                className="rounded-lg bg-black/75 p-1.5 text-zinc-200 hover:bg-black hover:text-amber-300 border border-white/10 backdrop-blur-md"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => enterDeleteMode(photo.id)}
                                title="Seleccionar para eliminar"
                                className="rounded-lg bg-black/75 p-1.5 text-zinc-300 hover:bg-red-600 hover:text-white border border-white/10 backdrop-blur-md"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}

                          {/* Title overlay bottom */}
                          {photo.title && (
                            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-3 pt-8">
                              <p className="truncate text-xs font-medium text-white">
                                {photo.title}
                              </p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </ReactGridLayout>
                </div>
              )
            )}
            </div>

            {showSideButtons && (
              <button
                type="button"
                onClick={addRightColumn}
                style={{ width: `${colWidth}px` }}
                title="Agregar 1 columna a la derecha"
                aria-label="Agregar 1 columna a la derecha"
                className="group flex shrink-0 flex-col items-center justify-center rounded-xl border-2 border-dashed border-amber-400/60 bg-amber-400/10 text-amber-400 hover:border-amber-400 hover:bg-amber-400/20 transition"
              >
                <Plus className="h-5 w-5 transition group-hover:scale-110" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Edit Photo Title / Caption Modal */}
      {editingPhoto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-serif text-xl font-semibold text-white">
                Información de la foto
              </h3>
              <button
                onClick={() => setEditingPhoto(null)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSavePhotoMeta} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-zinc-400">
                  Título (opcional)
                </label>
                <input
                  type="text"
                  value={photoTitleInput}
                  onChange={(e) => setPhotoTitleInput(e.target.value)}
                  placeholder="Ej. Amanecer en Patagonia"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-sm text-zinc-100 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-zinc-400">
                  Descripción / Datos EXIF / Historia (opcional)
                </label>
                <textarea
                  rows={3}
                  value={photoCaptionInput}
                  onChange={(e) => setPhotoCaptionInput(e.target.value)}
                  placeholder="Ej. 35mm · f/2.8 · ISO 400 — Tomada en El Chaltén"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-sm text-zinc-100 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingPhoto(null)}
                  className="rounded-xl px-4 py-2 text-xs font-medium text-zinc-400 hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingPhotoMeta}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-300"
                >
                  {savingPhotoMeta && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  <span>Guardar</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
