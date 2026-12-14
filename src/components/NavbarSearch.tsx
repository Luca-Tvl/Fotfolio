"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Images, Loader2, Search, User, X } from "lucide-react";

interface SearchUser {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  location: string | null;
  _count: { portfolios: number };
}

interface SearchPortfolio {
  id: string;
  title: string;
  slug: string;
  user: {
    username: string;
    displayName: string;
  };
  photos: Array<{
    imageUrl: string;
    thumbUrl: string | null;
  }>;
  _count: { photos: number };
}

export function NavbarSearch() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mobileInputRef = useRef<HTMLInputElement | null>(null);

  const [query, setQuery] = useState("");
  const [openDropdown, setOpenDropdown] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState<SearchUser[]>([]);
  const [portfolios, setPortfolios] = useState<SearchPortfolio[]>([]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setUsers([]);
      setPortfolios([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const data = await res.json();
        setUsers(Array.isArray(data.users) ? data.users : []);
        setPortfolios(Array.isArray(data.portfolios) ? data.portfolios : []);
      } catch {
        // Ignore aborted fetches
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpenDropdown(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpenDropdown(false);
        setMobileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (mobileOpen) {
      setTimeout(() => mobileInputRef.current?.focus(), 50);
    }
  }, [mobileOpen]);

  function handleSelect() {
    setOpenDropdown(false);
    setMobileOpen(false);
    setQuery("");
  }

  const hasQuery = query.trim().length > 0;
  const hasResults = users.length > 0 || portfolios.length > 0;

  const resultsContent = (
    <div className="max-h-[70vh] overflow-y-auto divide-y divide-zinc-800/80">
      {loading ? (
        <div className="flex items-center justify-center gap-2 py-6 text-xs text-zinc-400">
          <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
          <span>Buscando...</span>
        </div>
      ) : !hasResults ? (
        <div className="py-6 text-center text-xs text-zinc-500">
          No se encontraron usuarios ni portfolios para &ldquo;{query.trim()}&rdquo;.
        </div>
      ) : (
        <>
          {users.length > 0 && (
            <div className="p-2">
              <p className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                Usuarios
              </p>
              <div className="space-y-0.5">
                {users.map((u) => (
                  <Link
                    key={u.id}
                    href={`/u/${u.username}`}
                    onClick={handleSelect}
                    className="flex items-center gap-3 rounded-xl px-2.5 py-2 hover:bg-zinc-800/80 transition"
                  >
                    {u.avatarUrl ? (
                      <img
                        src={u.avatarUrl}
                        alt={u.displayName}
                        className="h-8 w-8 shrink-0 rounded-full object-cover border border-zinc-700"
                      />
                    ) : (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-400/15 text-xs font-serif font-semibold text-amber-400">
                        <User className="h-4 w-4" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-zinc-100">
                        {u.displayName}
                      </p>
                      <p className="truncate text-xs text-zinc-400">
                        @{u.username} · {u._count.portfolios}{" "}
                        {u._count.portfolios === 1 ? "portfolio" : "portfolios"}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {portfolios.length > 0 && (
            <div className="p-2">
              <p className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                Portfolios
              </p>
              <div className="space-y-0.5">
                {portfolios.map((p) => {
                  const preview =
                    p.photos[0]?.thumbUrl || p.photos[0]?.imageUrl || null;
                  return (
                    <Link
                      key={p.id}
                      href={`/u/${p.user.username}/${p.slug}`}
                      onClick={handleSelect}
                      className="flex items-center gap-3 rounded-xl px-2.5 py-2 hover:bg-zinc-800/80 transition"
                    >
                      {preview ? (
                        <img
                          src={preview}
                          alt={p.title}
                          className="h-9 w-12 shrink-0 rounded-lg object-cover border border-zinc-800"
                        />
                      ) : (
                        <div className="flex h-9 w-12 shrink-0 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-600">
                          <Images className="h-4 w-4" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-zinc-100">
                          {p.title}
                        </p>
                        <p className="truncate text-xs text-zinc-400">
                          por {p.user.displayName} · {p._count.photos}{" "}
                          {p._count.photos === 1 ? "foto" : "fotos"}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );

  return (
    <div ref={containerRef} className="relative flex items-center">
      {/* Desktop Search Input */}
      <div className="relative hidden md:block w-52 lg:w-72">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
        <input
          type="text"
          value={query}
          onFocus={() => setOpenDropdown(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpenDropdown(true);
          }}
          placeholder="Buscar usuarios o portfolios..."
          className="w-full rounded-full border border-zinc-800 bg-zinc-900/90 py-1.5 pl-8 pr-7 text-xs text-zinc-100 placeholder-zinc-500 focus:border-amber-400 focus:outline-none transition"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Limpiar búsqueda"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}

        {openDropdown && hasQuery && (
          <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl">
            {resultsContent}
          </div>
        )}
      </div>

      {/* Mobile Search Trigger Icon */}
      <button
        type="button"
        onClick={() => setMobileOpen((v) => !v)}
        aria-label="Buscar usuarios o portfolios"
        title="Buscar usuarios o portfolios"
        className="inline-flex md:hidden items-center justify-center rounded-full p-1.5 sm:p-2 text-zinc-400 hover:bg-zinc-800/80 hover:text-zinc-100 transition"
      >
        <Search className="h-4 w-4" />
      </button>

      {/* Mobile Full-Width Search Overlay */}
      {mobileOpen && (
        <div className="fixed inset-x-0 top-14 sm:top-16 z-50 border-b border-zinc-800 bg-zinc-950 p-3 shadow-2xl md:hidden">
          <div className="relative flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                ref={mobileInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar usuarios o portfolios..."
                className="w-full rounded-full border border-zinc-800 bg-zinc-900 py-2 pl-9 pr-8 text-sm text-zinc-100 placeholder-zinc-500 focus:border-amber-400 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="rounded-full px-2.5 py-1.5 text-xs font-medium text-zinc-400 hover:text-white"
            >
              Cerrar
            </button>
          </div>

          {hasQuery && (
            <div className="mt-2 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/60">
              {resultsContent}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
