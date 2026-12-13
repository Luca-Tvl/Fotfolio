import Link from "next/link";
import { Globe, Instagram, Mail, MapPin, Phone } from "lucide-react";

export interface PublicAuthor {
  username: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  location: string | null;
  contactEmail: string | null;
  phone: string | null;
  website: string | null;
  instagram: string | null;
}

export function AuthorContactCard({
  author,
  theme = "dark",
  showProfileLink = false,
}: {
  author: PublicAuthor;
  theme?: "dark" | "light";
  showProfileLink?: boolean;
}) {
  const isLight = theme === "light";

  const hasAnyContact = Boolean(
    author.contactEmail || author.phone || author.instagram || author.website
  );

  const cleanPhoneHref = author.phone
    ? `https://wa.me/${author.phone.replace(/[^0-9]/g, "")}`
    : null;

  return (
    <div
      className={`overflow-hidden rounded-3xl border p-5 sm:p-8 ${
        isLight
          ? "border-stone-200 bg-white text-stone-900 shadow-sm"
          : "border-zinc-800/90 bg-zinc-900/50 text-zinc-100"
      }`}
    >
      <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="flex min-w-0 flex-col sm:flex-row sm:items-start gap-4 sm:gap-5">
          {author.avatarUrl ? (
            <img
              src={author.avatarUrl}
              alt={author.displayName}
              className={`h-20 w-20 shrink-0 rounded-full object-cover border ${
                isLight ? "border-stone-200" : "border-zinc-700"
              }`}
            />
          ) : (
            <div
              className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-full text-3xl font-serif font-semibold ${
                isLight
                  ? "bg-amber-100 text-amber-800 border border-amber-200"
                  : "bg-amber-400/15 text-amber-400 border border-amber-400/30"
              }`}
            >
              {author.displayName.charAt(0).toUpperCase()}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold break-words">
                {author.displayName}
              </h2>
              {showProfileLink ? (
                <Link
                  href={`/u/${author.username}`}
                  className={`max-w-full truncate rounded-full px-3 py-0.5 text-xs font-medium transition ${
                    isLight
                      ? "bg-stone-100 text-stone-700 hover:bg-stone-200"
                      : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                  }`}
                >
                  @{author.username} · Ver todos sus portfolios
                </Link>
              ) : (
                <span
                  className={`text-sm ${
                    isLight ? "text-stone-500" : "text-zinc-400"
                  }`}
                >
                  @{author.username}
                </span>
              )}
            </div>

            {author.location && (
              <p
                className={`mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium ${
                  isLight ? "text-stone-500" : "text-zinc-400"
                }`}
              >
                <MapPin className="h-3.5 w-3.5 text-amber-500" />
                <span>{author.location}</span>
              </p>
            )}

            {author.bio && (
              <p
                className={`mt-3 max-w-2xl text-sm leading-relaxed ${
                  isLight ? "text-stone-600" : "text-zinc-300"
                }`}
              >
                {author.bio}
              </p>
            )}
          </div>
        </div>

        {/* Contact Actions */}
        {hasAnyContact && (
          <div className="flex flex-wrap gap-2.5 md:max-w-xs md:justify-end">
            {author.contactEmail && (
              <a
                href={`mailto:${author.contactEmail}`}
                className={`inline-flex max-w-full items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                  isLight
                    ? "bg-stone-900 text-white hover:bg-stone-800"
                    : "bg-amber-400 text-zinc-950 hover:bg-amber-300"
                }`}
              >
                <Mail className="h-4 w-4 shrink-0" />
                <span className="truncate">{author.contactEmail}</span>
              </a>
            )}

            {author.phone && cleanPhoneHref && (
              <a
                href={cleanPhoneHref}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                  isLight
                    ? "border-stone-300 bg-stone-50 text-stone-800 hover:bg-stone-100"
                    : "border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800"
                }`}
              >
                <Phone className="h-3.5 w-3.5 text-amber-500" />
                <span>{author.phone}</span>
              </a>
            )}

            {author.instagram && (
              <a
                href={`https://instagram.com/${author.instagram.replace(/^@/, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                  isLight
                    ? "border-stone-300 bg-stone-50 text-stone-800 hover:bg-stone-100"
                    : "border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800"
                }`}
              >
                <Instagram className="h-3.5 w-3.5 text-amber-500" />
                <span>@{author.instagram.replace(/^@/, "")}</span>
              </a>
            )}

            {author.website && (
              <a
                href={
                  author.website.startsWith("http")
                    ? author.website
                    : `https://${author.website}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                  isLight
                    ? "border-stone-300 bg-stone-50 text-stone-800 hover:bg-stone-100"
                    : "border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800"
                }`}
              >
                <Globe className="h-3.5 w-3.5 text-amber-500" />
                <span>Sitio web</span>
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
