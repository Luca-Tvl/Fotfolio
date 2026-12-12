import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  hashPassword,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/auth";
import { isValidUsername } from "@/lib/utils";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const rawUsername = String(body.username || "")
      .trim()
      .toLowerCase();
    const email = String(body.email || "")
      .trim()
      .toLowerCase();
    const displayName = String(body.displayName || "").trim();
    const password = String(body.password || "");

    if (!rawUsername || !email || !displayName || !password) {
      return NextResponse.json(
        { error: "Todos los campos son obligatorios." },
        { status: 400 }
      );
    }

    if (!isValidUsername(rawUsername)) {
      return NextResponse.json(
        {
          error:
            "El nombre de usuario debe tener entre 3 y 30 caracteres (solo letras minúsculas, números, guiones o guiones bajos).",
        },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "La contraseña debe tener al menos 6 caracteres." },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ username: rawUsername }, { email }],
      },
    });

    if (existing) {
      if (existing.username === rawUsername) {
        return NextResponse.json(
          { error: "Ese nombre de usuario ya está en uso." },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: "Ya existe una cuenta con ese correo electrónico." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);

    const user = await prisma.user.create({
      data: {
        username: rawUsername,
        email,
        displayName,
        passwordHash,
        contactEmail: email,
      },
      select: {
        id: true,
        username: true,
        email: true,
        displayName: true,
      },
    });

    const token = await signSessionToken({
      userId: user.id,
      username: user.username,
    });

    const response = NextResponse.json({ user }, { status: 201 });
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });

    return response;
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json(
      { error: "Ocurrió un error al crear la cuenta." },
      { status: 500 }
    );
  }
}
