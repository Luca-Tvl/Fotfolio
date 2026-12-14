import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PortfolioEditor } from "@/components/PortfolioEditor";

export const dynamic = "force-dynamic";

export default async function EditPortfolioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { id } = await params;

  const portfolio = await prisma.portfolio.findFirst({
    where: { id, userId: user.id },
    include: {
      photos: {
        orderBy: [{ y: "asc" }, { x: "asc" }, { createdAt: "asc" }],
      },
    },
  });

  if (!portfolio) {
    notFound();
  }

  const autoCompress = process.env.AUTO_COMPRESS_IMAGES === "true";

  return (
    <PortfolioEditor
      initialPortfolio={portfolio}
      username={user.username}
      autoCompress={autoCompress}
    />
  );
}
