import Link from "next/link";
import { Aperture, Compass, LayoutGrid, UserCircle2, ExternalLink } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { LogoutButton } from "@/components/LogoutButton";
import { NavbarSearch } from "@/components/NavbarSearch";

export async function Navbar() {
  const user = await getCurrentUser();

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur-md">
      <div className="flex h-14 sm:h-16 w-full items-center justify-between gap-1.5 px-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 sm:gap-6 min-w-0">
          <Link
            href="/"
            className="flex items-center gap-1.5 sm:gap-2 text-zinc-100 hover:opacity-90 transition shrink-0"
          >
            <span className="flex h-7 w-7 sm:h-9 sm:w-9 items-center justify-center rounded-lg sm:rounded-xl bg-amber-400 text-zinc-950 shadow-sm">
              <Aperture className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.2]" />
            </span>
            <span className="font-serif text-base sm:text-xl font-semibold tracking-tight">
              Fotfolio
            </span>
          </Link>

          <Link
            href="/#explorar"
            title="Explorar portfolios"
            className="hidden min-[360px]:inline-flex items-center gap-1.5 rounded-full px-1.5 sm:px-2 py-1 text-sm text-zinc-400 hover:text-zinc-100 transition shrink-0"
          >
            <Compass className="h-4 w-4" />
            <span className="hidden sm:inline">Explorar</span>
          </Link>

          <NavbarSearch />
        </div>

        <nav className="flex items-center gap-1 sm:gap-3 shrink-0">
          {user ? (
            <>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-full bg-zinc-900 border border-zinc-800 px-2.5 sm:px-3.5 py-1.5 text-xs sm:text-sm font-medium text-zinc-100 hover:border-zinc-700 hover:bg-zinc-800 transition whitespace-nowrap"
              >
                <LayoutGrid className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-400 shrink-0" />
                <span className="sm:hidden">Portfolios</span>
                <span className="hidden sm:inline">Mis Portfolios</span>
              </Link>

              <Link
                href="/dashboard/profile"
                title="Contacto y Perfil"
                className="inline-flex items-center gap-1.5 rounded-full px-1.5 sm:px-3 py-1.5 text-sm text-zinc-300 hover:text-zinc-100 hover:bg-zinc-800/80 transition shrink-0"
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
                className="rounded-full px-2.5 sm:px-4 py-1.5 text-xs sm:text-sm font-medium text-zinc-300 hover:text-white transition whitespace-nowrap"
              >
                <span className="sm:hidden">Entrar</span>
                <span className="hidden sm:inline">Iniciar sesión</span>
              </Link>
              <Link
                href="/register"
                className="rounded-full bg-amber-400 px-2.5 sm:px-4 py-1.5 text-xs sm:text-sm font-semibold text-zinc-950 hover:bg-amber-300 transition shadow-sm whitespace-nowrap"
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
