import Link from "next/link";
import { Aperture, Compass, LayoutGrid, UserCircle2, ExternalLink } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { LogoutButton } from "@/components/LogoutButton";

export async function Navbar() {
  const user = await getCurrentUser();

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-zinc-100 hover:opacity-90 transition"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400 text-zinc-950 shadow-sm">
              <Aperture className="h-5 w-5 stroke-[2.2]" />
            </span>
            <span className="font-serif text-xl font-semibold tracking-tight">
              Fotfolio
            </span>
          </Link>

          <Link
            href="/#explorar"
            className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-zinc-100 transition"
          >
            <Compass className="h-4 w-4" />
            <span>Explorar</span>
          </Link>
        </div>

        <nav className="flex items-center gap-2 sm:gap-3">
          {user ? (
            <>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-full bg-zinc-900 border border-zinc-800 px-3.5 py-1.5 text-sm font-medium text-zinc-100 hover:border-zinc-700 hover:bg-zinc-800 transition"
              >
                <LayoutGrid className="h-4 w-4 text-amber-400" />
                <span>Mis Portfolios</span>
              </Link>

              <Link
                href="/dashboard/profile"
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-zinc-300 hover:text-zinc-100 hover:bg-zinc-800/80 transition"
              >
                <UserCircle2 className="h-4 w-4" />
                <span className="hidden md:inline">Contacto y Perfil</span>
              </Link>

              <Link
                href={`/u/${user.username}`}
                className="hidden sm:inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium text-amber-300/90 bg-amber-400/10 border border-amber-400/20 hover:bg-amber-400/15 transition"
                title="Ver mi perfil público"
              >
                <span>/u/{user.username}</span>
                <ExternalLink className="h-3 w-3" />
              </Link>

              <LogoutButton />
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-full px-4 py-1.5 text-sm font-medium text-zinc-300 hover:text-white transition"
              >
                Iniciar sesión
              </Link>
              <Link
                href="/register"
                className="rounded-full bg-amber-400 px-4 py-1.5 text-sm font-semibold text-zinc-950 hover:bg-amber-300 transition shadow-sm"
              >
                Crear cuenta
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
