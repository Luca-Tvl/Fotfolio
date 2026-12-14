import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getCloudinaryConfig, signCloudinaryParams } from "@/lib/storage";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const cloudinary = getCloudinaryConfig();
  if (!cloudinary) {
    return NextResponse.json({ direct: false });
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = "fotfolio";
  const signature = signCloudinaryParams(
    { folder, timestamp },
    cloudinary.apiSecret
  );

  return NextResponse.json({
    direct: true,
    cloudName: cloudinary.cloudName,
    apiKey: cloudinary.apiKey,
    timestamp,
    folder,
    signature,
  });
}
