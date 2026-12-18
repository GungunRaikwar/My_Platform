import AdminDashboard from "@/components/admin-dashboard";
import { getAdminAccess } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export const instant = false;

export default async function AdminPage() {
  const access = await getAdminAccess();

  if (!access.user) {
    redirect(access.reason === "unauthenticated" ? "/login" : "/");
  }

  const [
    plans,
    activePlans,
    providers,
    activeProviders,
    genres,
    movies,
    publishedMovies,
    series,
    publishedSeries,
    episodes,
    publishedEpisodes,
  ] = await Promise.all([
    prisma.rechargePlan.count(),
    prisma.rechargePlan.count({ where: { isActive: true } }),
    prisma.provider.count(),
    prisma.provider.count({ where: { isActive: true } }),
    prisma.genre.count(),
    prisma.movie.count(),
    prisma.movie.count({ where: { status: "PUBLISHED" } }),
    prisma.series.count(),
    prisma.series.count({ where: { status: "PUBLISHED" } }),
    prisma.episode.count(),
    prisma.episode.count({ where: { status: "PUBLISHED" } }),
  ]);

  return (
    <AdminDashboard initialCounts={{
      plans,
      activePlans,
      providers,
      activeProviders,
      genres,
      movies,
      publishedMovies,
      series,
      publishedSeries,
      episodes,
      publishedEpisodes,
    }} />
  );
}
