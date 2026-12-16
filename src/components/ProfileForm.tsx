"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Camera,
  Check,
  Crop,
  ExternalLink,
  Globe,
  Instagram,
  Loader2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Save,
} from "lucide-react";
import { AvatarCropModal } from "@/components/AvatarCropModal";

interface UserProfile {
  id: string;
  username: string;
  email: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  location: string | null;
  contactEmail: string | null;
  phone: string | null;
  website: string | null;
  instagram: string | null;
}

export function ProfileForm({ initialUser }: { initialUser: UserProfile }) {
  const router = useRouter();
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    initialUser.avatarUrl
  );
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [cropIsObjectUrl, setCropIsObjectUrl] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const [displayName, setDisplayName] = useState(initialUser.displayName);
  const [username, setUsername] = useState(initialUser.username);
  const [bio, setBio] = useState(initialUser.bio || "");
  const [location, setLocation] = useState(initialUser.location || "");
  const [contactEmail, setContactEmail] = useState(
    initialUser.contactEmail || ""
  );
  const [phone, setPhone] = useState(initialUser.phone || "");
  const [instagram, setInstagram] = useState(initialUser.instagram || "");
  const [website, setWebsite] = useState(initialUser.website || "");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedOk, setSavedOk] = useState(false);

  function closeCropModal() {
    if (cropSrc && cropIsObjectUrl) {
      URL.revokeObjectURL(cropSrc);
    }
    setCropSrc(null);
    setCropIsObjectUrl(false);
  }

  function openCropWithFile(file: File) {
    if (cropSrc && cropIsObjectUrl) {
      URL.revokeObjectURL(cropSrc);
    }
    const objectUrl = URL.createObjectURL(file);
    setCropSrc(objectUrl);
    setCropIsObjectUrl(true);
  }

  function handleAvatarSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    openCropWithFile(file);
  }

  async function uploadCroppedAvatar(file: File) {
    setUploadingAvatar(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/profile/avatar", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo actualizar la foto de perfil.");
        return;
      }
      setAvatarUrl(data.avatarUrl);
      closeCropModal();
      router.refresh();
    } catch {
      setError("Error al subir la imagen de perfil.");
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedOk(false);

    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          username,
          bio,
          location,
          contactEmail,
          phone,
          instagram,
          website,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo guardar el perfil.");
        return;
      }
      setUsername(data.user.username);
      setSavedOk(true);
      router.refresh();
      setTimeout(() => setSavedOk(false), 3000);
    } catch {
      setError("Error de conexión al guardar.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white transition"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Volver a mis portfolios</span>
        </Link>

        <Link
          href={`/u/${username}`}
          className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/10 border border-amber-400/25 px-3.5 py-1.5 text-xs font-medium text-amber-300 hover:bg-amber-400/20 transition"
        >
          <span>Ver perfil público</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="rounded-3xl border border-zinc-800/90 bg-zinc-900/50 p-5 sm:p-8">
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
          Perfil público e información de contacto
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          Estos datos se mostrarán en tu página de autor y al pie de cada uno de
          tus portfolios públicos para que potenciales clientes puedan
          contactarte.
        </p>

        {error && (
          <div className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        )}

        {/* Avatar section */}
        <div className="mt-6 flex flex-wrap items-center gap-4 sm:gap-5 border-b border-zinc-800/80 pb-6">
          <div className="relative h-20 w-20 shrink-0">
            <div className="h-20 w-20 overflow-hidden rounded-full border-2 border-zinc-700 bg-zinc-950">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-2xl font-serif font-semibold text-amber-400">
                  {displayName.charAt(0).toUpperCase()}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                if (avatarUrl) {
                  setCropSrc(avatarUrl);
                  setCropIsObjectUrl(false);
                } else {
                  avatarInputRef.current?.click();
                }
              }}
              title={
                avatarUrl
                  ? "Ajustar o cambiar foto de perfil"
                  : "Subir foto de perfil"
              }
              aria-label="Editar foto de perfil"
              className="absolute -bottom-0.5 -right-0.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-zinc-900 bg-amber-400 text-zinc-950 shadow-md hover:bg-amber-300 transition"
            >
              <Pencil className="h-3.5 w-3.5 stroke-[2.4]" />
            </button>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800 transition">
                {uploadingAvatar ? (
                  <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
                ) : (
                  <Camera className="h-4 w-4 text-amber-400" />
                )}
                <span>
                  {uploadingAvatar ? "Subiendo..." : "Subir foto de perfil"}
                </span>
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={handleAvatarSelect}
                  className="hidden"
                />
              </label>

              {avatarUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setCropSrc(avatarUrl);
                    setCropIsObjectUrl(false);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs font-medium text-zinc-300 hover:border-zinc-700 hover:text-white transition"
                >
                  <Crop className="h-3.5 w-3.5 text-amber-400" />
                  <span>Ajustar encuadre</span>
                </button>
              )}
            </div>
            <p className="mt-1.5 text-xs text-zinc-500">
              Tocá el lápiz sobre tu foto para ajustar el encuadre o cambiarla.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
                Nombre visible
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
                Usuario público (/u/usuario)
              </label>
              <div className="flex items-center rounded-xl border border-zinc-800 bg-zinc-950 focus-within:border-amber-400">
                <span className="pl-3.5 pr-1 text-sm text-zinc-500">/u/</span>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) =>
                    setUsername(
                      e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, "")
                    )
                  }
                  className="min-w-0 w-full rounded-r-xl bg-transparent py-2.5 pr-3.5 text-sm text-zinc-100 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
              Biografía / Presentación
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Contá qué tipo de fotografía hacés, tu estilo, experiencia o disponibilidad para proyectos..."
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-zinc-400">
              <MapPin className="h-3.5 w-3.5 text-amber-400" />
              Ubicación
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Ej. Buenos Aires, Argentina · Disponible para viajar"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="border-t border-zinc-800/80 pt-6">
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-zinc-200">
              Canales de contacto públicos
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-zinc-400">
                  <Mail className="h-3.5 w-3.5 text-amber-400" />
                  Email público de contacto
                </label>
                <input
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="hola@tufotografia.com"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-zinc-400">
                  <Phone className="h-3.5 w-3.5 text-amber-400" />
                  Teléfono / WhatsApp
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+54 9 11 1234-5678"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-zinc-400">
                  <Instagram className="h-3.5 w-3.5 text-amber-400" />
                  Instagram (usuario)
                </label>
                <div className="flex items-center rounded-xl border border-zinc-800 bg-zinc-950 focus-within:border-amber-400">
                  <span className="pl-3.5 pr-1 text-sm text-zinc-500">@</span>
                  <input
                    type="text"
                    value={instagram}
                    onChange={(e) =>
                      setInstagram(e.target.value.replace(/^@/, ""))
                    }
                    placeholder="tu.instagram"
                    className="min-w-0 w-full rounded-r-xl bg-transparent py-2.5 pr-3.5 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-zinc-400">
                  <Globe className="h-3.5 w-3.5 text-amber-400" />
                  Sitio web / Enlace externo
                </label>
                <input
                  type="url"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://tufotografia.com"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4">
            <div>
              {savedOk && (
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-400">
                  <Check className="h-4 w-4" />
                  Cambios guardados correctamente
                </span>
              )}
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-6 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-amber-300 disabled:opacity-60 transition"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span>Guardar perfil</span>
            </button>
          </div>
        </form>
      </div>

      {cropSrc && (
        <AvatarCropModal
          imageSrc={cropSrc}
          onClose={closeCropModal}
          onConfirm={uploadCroppedAvatar}
          onSelectNewFile={openCropWithFile}
        />
      )}
    </div>
  );
}
