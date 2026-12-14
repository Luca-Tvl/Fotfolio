"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  LayoutGrid,
  Globe,
  Lock,
  ExternalLink,
  Copy,
  Check,
  Trash2,
  Images,
  UserCircle2,
  X,
  Loader2,
} from "lucide-react";

interface PortfolioSummary {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  isPublic: boolean;
  theme: string;
  _count: { photos: number };
  photos: Array<{
    id: string;
    imageUrl: string;
    thumbUrl?: string | null;
    title: string | null;
  }>;
}

interface DashboardUser {
  id: string;
  username: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  contactEmail: string | null;
  instagram: string | null;
}

export function DashboardClient({
  user,
  initialPortfolios,
}: {
  user: DashboardUser;
  initialPortfolios: PortfolioSummary[];
}) {
  const router = useRouter();
  const [portfolios, setPortfolios] =
    useState<PortfolioSummary[]>(initialPortfolios);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [isPublic, setIsPublic] = useState(true);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  function copyUrl(path: string, key: string) {
    const fullUrl = `${window.location.origin}${path}`;
    navigator.clipboard.writeText(fullUrl);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  async function handleCreatePortfolio(e: React.FormEvent) {
    e.preventDefault();
    setCreateError(null);
    setCreating(true);

    try {
      const res = await fetch("/api/portfolios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, theme, isPublic }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCreateError(data.error || "No se pudo crear el portfolio.");
        return;
      }

      router.push(`/dashboard/portfolios/${data.portfolio.id}`);
      router.refresh();
    } catch {
      setCreateError("Error de red al crear el portfolio.");
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(id: string, portfolioTitle: string) {
    const ok = window.confirm(
      `¿Seguro que querés eliminar el portfolio "${portfolioTitle}" y todas sus fotos? Esta acción no se puede deshacer.`
    );
    if (!ok) return;

    const res = await fetch(`/api/portfolios/${id}`, { method: "DELETE" });
    if (res.ok) {
      setPortfolios((prev) => prev.filter((p) => p.id !== id));
      router.refresh();
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-3 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Header banner */}
      <div className="mb-10 flex flex-col gap-6 rounded-3xl border border-zinc-800/90 bg-zinc-900/50 p-4 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 flex-col sm:flex-row sm:items-start gap-4">
          {user.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.displayName}
              className="h-16 w-16 shrink-0 rounded-full object-cover border border-zinc-700"
            />
          ) : (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-amber-400/15 text-amber-400 border border-amber-400/30 text-2xl font-serif font-semibold">
              {user.displayName.charAt(0).toUpperCase()}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-white break-words">
              Hola, {user.displayName}
            </h1>
            <p className="mt-1 text-sm text-zinc-400 max-w-xl">
              Creá múltiples portfolios temáticos, ajustá la posición y tamaño
              de cada foto en la grilla y compartilos públicamente.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Link
                href={`/u/${user.username}`}
                className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-zinc-800/90 px-3 py-1 text-xs font-medium text-zinc-200 hover:bg-zinc-700 transition"
              >
                <Globe className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span className="truncate">Perfil: /u/{user.username}</span>
                <ExternalLink className="h-3 w-3 shrink-0 opacity-70" />
              </Link>

              <button
                onClick={() => copyUrl(`/u/${user.username}`, "profile")}
                className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-950/70 px-3 py-1 text-xs text-zinc-300 hover:border-zinc-700 hover:text-white transition"
              >
                {copiedKey === "profile" ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="text-emerald-300">Enlace copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copiar enlace de perfil</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/dashboard/profile"
            className="inline-flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-sm font-medium text-zinc-200 hover:bg-zinc-800 transition"
          >
            <UserCircle2 className="h-4 w-4 text-amber-400" />
            <span>Editar contacto y bio</span>
          </Link>

          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-amber-300 transition shadow-sm"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>Nuevo Portfolio</span>
          </button>
        </div>
      </div>

      {/* Portfolios Grid */}
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-zinc-100">
          Tus Portfolios ({portfolios.length})
        </h2>
      </div>

      {portfolios.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-zinc-800 bg-zinc-900/30 px-6 py-20 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-400/10 text-amber-400 border border-amber-400/20">
            <LayoutGrid className="h-7 w-7" />
          </div>
          <h3 className="font-serif text-xl font-semibold text-white">
            Todavía no creaste ningún portfolio
          </h3>
          <p className="mt-2 max-w-md text-sm text-zinc-400">
            Podés tener tantos portfolios como quieras (por ejemplo: Retratos,
            Arquitectura, Bodas o Viajes), cada uno con su propia grilla a
            medida.
          </p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-amber-300 transition"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>Crear mi primer portfolio</span>
          </button>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {portfolios.map((portfolio) => {
            const publicPath = `/u/${user.username}/${portfolio.slug}`;
            return (
              <div
                key={portfolio.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-800/90 bg-zinc-900/50 hover:border-zinc-700 transition"
              >
                {/* Cover / Mosaic preview */}
                <Link
                  href={`/dashboard/portfolios/${portfolio.id}`}
                  className="relative aspect-[16/10] w-full overflow-hidden bg-zinc-950"
                >
                  {portfolio.photos.length === 0 ? (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-zinc-600">
                      <Images className="h-8 w-8" />
                      <span className="text-xs">Sin fotos aún</span>
                    </div>
                  ) : portfolio.photos.length === 1 ? (
                    <img
                      src={portfolio.photos[0].thumbUrl || portfolio.photos[0].imageUrl}
                      alt={portfolio.title}
                      className="h-full w-full object-cover group-hover:scale-[1.03] transition duration-500"
                    />
                  ) : (
                    <div className="grid h-full w-full grid-cols-2 gap-0.5 bg-zinc-900">
                      {portfolio.photos.slice(0, 4).map((photo) => (
                        <img
                          key={photo.id}
                          src={photo.thumbUrl || photo.imageUrl}
                          alt={photo.title || portfolio.title}
                          className="h-full w-full object-cover"
                        />
                      ))}
                    </div>
                  )}

                  <div className="absolute left-3 top-3 flex items-center gap-1.5">
                    {portfolio.isPublic ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-950 backdrop-blur">
                        <Globe className="h-3 w-3" />
                        Público
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-zinc-900/90 border border-zinc-700 px-2.5 py-0.5 text-[11px] font-medium text-zinc-300 backdrop-blur">
                        <Lock className="h-3 w-3" />
                        Privado
                      </span>
                    )}
                  </div>

                  <div className="absolute bottom-3 right-3 rounded-full bg-zinc-950/80 px-2.5 py-0.5 text-xs text-zinc-300 backdrop-blur">
                    {portfolio._count.photos}{" "}
                    {portfolio._count.photos === 1 ? "foto" : "fotos"}
                  </div>
                </Link>

                {/* Info & Actions */}
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <h3 className="font-serif text-xl font-semibold text-white">
                      {portfolio.title}
                    </h3>
                    {portfolio.description ? (
                      <p className="mt-1 line-clamp-2 text-sm text-zinc-400">
                        {portfolio.description}
                      </p>
                    ) : (
                      <p className="mt-1 text-sm italic text-zinc-600">
                        Sin descripción
                      </p>
                    )}
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-zinc-800/80 pt-4">
                    <Link
                      href={`/dashboard/portfolios/${portfolio.id}`}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-zinc-100 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-400 transition"
                    >
                      <LayoutGrid className="h-3.5 w-3.5" />
                      <span>Editar Grilla</span>
                    </Link>

                    {portfolio.isPublic && (
                      <>
                        <button
                          onClick={() => copyUrl(publicPath, portfolio.id)}
                          title="Copiar link público"
                          className="inline-flex items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 p-2 text-zinc-300 hover:border-zinc-700 hover:text-white transition"
                        >
                          {copiedKey === portfolio.id ? (
                            <Check className="h-4 w-4 text-emerald-400" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </button>

                        <Link
                          href={publicPath}
                          title="Abrir vista pública"
                          className="inline-flex items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 p-2 text-zinc-300 hover:border-zinc-700 hover:text-white transition"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Link>
                      </>
                    )}

                    <button
                      onClick={() => handleDelete(portfolio.id, portfolio.title)}
                      title="Eliminar portfolio"
                      className="inline-flex items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 p-2 text-zinc-500 hover:border-red-500/40 hover:text-red-400 transition"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Portfolio Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-serif text-2xl font-semibold text-white">
                Nuevo Portfolio
              </h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {createError && (
              <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreatePortfolio} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
                  Título del portfolio
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ej. Arquitectura Minimalista, Retratos 2026..."
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
                  Descripción (opcional)
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Contá brevemente la historia o temática de esta serie..."
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
                    Tema visual
                  </label>
                  <select
                    value={theme}
                    onChange={(e) =>
                      setTheme(e.target.value as "dark" | "light")
                    }
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 focus:border-amber-400 focus:outline-none"
                  >
                    <option value="dark">Oscuro (Galería Noche)</option>
                    <option value="light">Claro (Editorial Papel)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
                    Visibilidad inicial
                  </label>
                  <select
                    value={isPublic ? "public" : "private"}
                    onChange={(e) => setIsPublic(e.target.value === "public")}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 focus:border-amber-400 focus:outline-none"
                  >
                    <option value="public">Público</option>
                    <option value="private">Borrador privado</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-xl px-4 py-2 text-sm text-zinc-400 hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-amber-300 disabled:opacity-60 transition"
                >
                  {creating && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Crear y armar grilla</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
