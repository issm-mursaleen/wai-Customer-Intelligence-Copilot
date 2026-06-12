import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth";
import AppLayoutClient from "@/components/layout/AppLayoutClient";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession();
  if (!session) redirect("/login");

  return (
    <AppLayoutClient userName={session.user?.name ?? "User"} userRole="Relationship Manager">
      {children}
    </AppLayoutClient>
  );
}
