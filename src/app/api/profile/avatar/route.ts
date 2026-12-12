import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deleteStoredImage, saveUploadedImage } from "@/lib/storage";

export async function POST(request: Request) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No se recibió ninguna imagen." },
        { status: 400 }
      );
    }

    const avatarUrl = await saveUploadedImage(file);

    if (currentUser.avatarUrl) {
      await deleteStoredImage(currentUser.avatarUrl);
    }

    const updated = await prisma.user.update({
      where: { id: currentUser.id },
      data: { avatarUrl },
      select: { avatarUrl: true },
    });

    return NextResponse.json({ avatarUrl: updated.avatarUrl });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Error al subir el avatar.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
