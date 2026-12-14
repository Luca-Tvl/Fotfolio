import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DashboardClient } from "@/components/DashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const portfolios = await prisma.portfolio.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
    include: {
      _count: { select: { photos: true } },
      photos: {
        orderBy: [{ y: "asc" }, { x: "asc" }],
        take: 4,
        select: { id: true, imageUrl: true, thumbUrl: true, title: true },
      },
    },
  });

  return <DashboardClient user={user} initialPortfolios={portfolios} />;
}
