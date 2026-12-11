"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { JeevaSetuLogo } from "@/components/jeeva-setu-logo";
import { useAppData } from "@/components/app-provider";
import type { UserRole } from "@/types";

const roleLabels: Record<UserRole, string> = {
  donor: "Donor workspace",
  inspector: "Inspector workspace",
  ngo: "NGO partner workspace",
  recovery: "Recovery workspace",
  admin: "Admin workspace",
};

export function AppShell({
  role,
  children,
}: {
  role: UserRole;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { status, profile, signOut } = useAppData();
  const [accountError, setAccountError] = useState<string | null>(null);
  const navItems = [
    { label: "Overview", href: `/dashboard/${role}`, icon: "⌂" },
    ...(role === "donor"
      ? [{ label: "Add a donation", href: "/dashboard/donor/add", icon: "＋" }]
      : []),
    ...(role === "ngo"
      ? [{ label: "Discover listings", href: "/dashboard/ngo/map", icon: "⌖" }]
      : []),
    ...(role === "admin"
      ? [{ label: "Impact dashboard", href: "/dashboard/admin/impact", icon: "↗" }]
      : []),
  ];

  useEffect(() => {
    if (status === "signed_out" || status === "profile_missing") {
      router.replace("/login");
    } else if (profile && profile.role !== role) {
      router.replace(`/dashboard/${profile.role}`);
    } else if (status === "error" && !profile) {
      router.replace("/login");
    }
  }, [profile, role, router, status]);

  if (status === "loading" || !profile || profile.role !== role) {
    return (
      <main className="dashboard-loading" role="status">
        Checking your JeevaSetu account…
      </main>
    );
  }

  async function handleSignOut() {
    setAccountError(null);
    try {
      await signOut();
      router.replace("/login");
    } catch (error) {
      setAccountError(
        error instanceof Error ? error.message : "Could not sign out.",
      );
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="sidebar-brand" href="/">
          <JeevaSetuLogo variant="sidebar" />
        </Link>
        <div className="sidebar-section-label">WORKSPACE</div>
        <nav className="sidebar-nav" aria-label="Dashboard navigation">
          {navItems.map((item) => (
            <Link
              href={item.href}
              className={`sidebar-link${pathname === item.href ? " active" : ""}`}
              aria-current={pathname === item.href ? "page" : undefined}
              key={item.label}
            >
              <span className="sidebar-link-icon">{item.icon}</span>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="pilot-chip">
            <span className="pilot-pulse" />
            ATME campus pilot
          </div>
          <p>Small steps. Shared impact.</p>
          <button className="sidebar-help" type="button" onClick={handleSignOut}>
            Sign out <span aria-hidden="true">↗</span>
          </button>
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
            <span className="account-name" title={profile.email}>
              {profile.name || profile.email}
            </span>
            <div className="user-avatar" aria-label={profile.name || profile.email}>
              {(profile.name || profile.email)[0]?.toUpperCase() ?? "U"}
            </div>
            <button
              className="account-signout"
              type="button"
              onClick={handleSignOut}
            >
              Sign out
            </button>
          </div>
        </header>
        {accountError && (
          <p className="form-error account-error" role="alert">
            {accountError}
          </p>
        )}
        <main className="dashboard-main">{children}</main>
      </div>
    </div>
  );
}
