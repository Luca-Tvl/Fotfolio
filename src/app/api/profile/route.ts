import { NextResponse } from "next/server";
import {
  getCurrentUser,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isValidUsername } from "@/lib/utils";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }
  return NextResponse.json({ user });
}

export async function PUT(request: Request) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const displayName = String(body.displayName || "").trim();
    const username = String(body.username || currentUser.username)
      .trim()
      .toLowerCase();

    if (!displayName) {
      return NextResponse.json(
        { error: "El nombre visible es obligatorio." },
        { status: 400 }
      );
    }

    if (!isValidUsername(username)) {
      return NextResponse.json(
        {
          error:
            "El nombre de usuario debe tener entre 3 y 30 caracteres (minúsculas, números, - o _).",
        },
        { status: 400 }
      );
    }

    if (username !== currentUser.username) {
      const taken = await prisma.user.findUnique({ where: { username } });
      if (taken) {
        return NextResponse.json(
          { error: "Ese nombre de usuario ya está en uso." },
          { status: 409 }
        );
      }
    }

    const cleanOptional = (val: unknown) => {
      const str = String(val ?? "").trim();
      return str.length > 0 ? str : null;
    };

    const updated = await prisma.user.update({
      where: { id: currentUser.id },
      data: {
        displayName,
        username,
        bio: cleanOptional(body.bio),
        location: cleanOptional(body.location),
        contactEmail: cleanOptional(body.contactEmail),
        phone: cleanOptional(body.phone),
        website: cleanOptional(body.website),
        instagram: cleanOptional(body.instagram)?.replace(/^@/, "") ?? null,
      },
      select: {
        id: true,
        username: true,
        email: true,
        displayName: true,
        bio: true,
        avatarUrl: true,
        location: true,
        contactEmail: true,
        phone: true,
        website: true,
        instagram: true,
      },
    });

    const response = NextResponse.json({ user: updated });

    if (updated.username !== currentUser.username) {
      const token = await signSessionToken({
        userId: updated.id,
        username: updated.username,
      });
      response.cookies.set(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
      });
    }

    return response;
  } catch (error) {
    console.error("Update profile error:", error);
    return NextResponse.json(
      { error: "No se pudo actualizar el perfil." },
      { status: 500 }
    );
  }
}
