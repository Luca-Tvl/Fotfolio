import Link from "next/link";
import { Aperture } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center px-4 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-900 text-amber-400 border border-zinc-800">
        <Aperture className="h-7 w-7" />
      </div>
      <h1 className="font-serif text-3xl font-semibold text-white">
        Página o portfolio no encontrado
      </h1>
      <p className="mt-2 max-w-md text-sm text-zinc-400">
        El enlace que buscás no existe o pertenece a un portfolio privado.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-full bg-amber-400 px-6 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-amber-300 transition"
      >
        Volver al inicio
      </Link>
    </div>
  );
}
