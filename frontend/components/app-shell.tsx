import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { RoleSelector } from "@/components/role-selector";
import type { UserRole } from "@/types";

const roleLabels: Record<UserRole, string> = {
  donor: "Donor workspace",
  inspector: "Inspector workspace",
  ngo: "NGO partner workspace",
  recovery: "Recovery workspace",
  admin: "Admin workspace",
};

const navItems = [
  { label: "Overview", href: "", icon: "⌂" },
];

export function AppShell({
  role,
  children,
}: {
  role: UserRole;
  children: React.ReactNode;
}) {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="sidebar-brand" href="/">
          <BrandMark />
        </Link>
        <div className="sidebar-section-label">WORKSPACE</div>
        <nav className="sidebar-nav" aria-label="Dashboard navigation">
          {navItems.map((item) => (
            <Link
              href={`/dashboard/${role}`}
              className="sidebar-link active"
              key={item.label}
            >
              <span className="sidebar-link-icon">{item.icon}</span>
              {item.label}
            </Link>
          ))}
          {role === "donor" && (
            <Link href="/dashboard/donor/add" className="sidebar-link">
              <span className="sidebar-link-icon">＋</span>
              Add a donation
            </Link>
          )}
        </nav>
        <div className="sidebar-bottom">
          <div className="pilot-chip">
            <span className="pilot-pulse" />
            ATME campus pilot
          </div>
          <p>Small steps. Shared impact.</p>
          <Link className="sidebar-help" href="/login">
            Switch demo role <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <span aria-hidden="true">/</span>
            <strong>{roleLabels[role]}</strong>
          </div>
          <div className="topbar-actions">
            <span className="demo-label">
              <span className="demo-dot" /> Demo mode
            </span>
            <RoleSelector role={role} />
            <div className="user-avatar" aria-label="Demo user">
              {role === "ngo" ? "N" : role === "admin" ? "A" : role[0].toUpperCase()}
            </div>
          </div>
        </header>
        <main className="dashboard-main">{children}</main>
      </div>
    </div>
  );
}
