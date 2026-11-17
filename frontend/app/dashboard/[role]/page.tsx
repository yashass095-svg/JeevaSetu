import { notFound } from "next/navigation";
import { RoleDashboard } from "@/components/role-dashboard";
import type { UserRole } from "@/types";

const roles = new Set<UserRole>([
  "donor",
  "inspector",
  "ngo",
  "recovery",
  "admin",
]);

export function generateStaticParams() {
  return Array.from(roles, (role) => ({ role }));
}

export default async function DashboardPage({
  params,
}: {
  params: Promise<{ role: string }>;
}) {
  const { role } = await params;
  if (!roles.has(role as UserRole)) notFound();
  return <RoleDashboard role={role as UserRole} />;
}
