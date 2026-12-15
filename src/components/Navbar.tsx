"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  BookmarkCheck,
  Building2,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  KeyRound,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Sun,
  Users,
  X,
} from "lucide-react";
import React, { useEffect, useState } from "react";
import { useTheme } from "@/components/ThemeProvider";
import type { Role } from "@/types/inventory";

interface NavbarProps {
  user: {
    name: string;
    email: string;
    role: Role;
  };
  activeHoldCount?: number;
  children?: React.ReactNode;
}

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

export function Navbar({ user, activeHoldCount, children }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [liveHoldCount, setLiveHoldCount] = useState<number | undefined>(
    activeHoldCount
  );
  const [liveName, setLiveName] = useState<string>(user.name);

  useEffect(() => {
    setLiveHoldCount(activeHoldCount);
  }, [activeHoldCount]);

  useEffect(() => {
    setLiveName(user.name);
  }, [user.name]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen && !logoutConfirmOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMobileOpen(false);
        setLogoutConfirmOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen, logoutConfirmOpen]);

  useEffect(() => {
    function onHoldsUpdated(event: Event) {
      const custom = event as CustomEvent<number>;
      if (typeof custom.detail === "number") {
        setLiveHoldCount(custom.detail);
      }
    }
    function onProfileUpdated(event: Event) {
      const custom = event as CustomEvent<string>;
      if (typeof custom.detail === "string" && custom.detail.trim()) {
        setLiveName(custom.detail.trim());
      }
    }
    window.addEventListener("estateflow:holds-updated", onHoldsUpdated);
    window.addEventListener("estateflow:profile-updated", onProfileUpdated);
    return () => {
      window.removeEventListener("estateflow:holds-updated", onHoldsUpdated);
      window.removeEventListener("estateflow:profile-updated", onProfileUpdated);
    };
  }, []);

  async function confirmLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setLogoutConfirmOpen(false);
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const isBuilder = user.role === "BUILDER";
  const homeHref = isBuilder ? "/builder" : "/buyer";
  const inBuilderProject = pathname.startsWith("/builder/projects/");

  const builderNavItems: NavItem[] = [
    {
      label: "Overview",
      href: "/builder",
      icon: LayoutDashboard,
    },
    {
      label: "Projects",
      href: "/builder/projects",
      icon: FolderKanban,
    },
    {
      label: "Towers & Inventory",
      href: "/builder/towers",
      icon: Layers,
    },
    {
      label: "Buyers",
      href: "/builder/buyers",
      icon: Users,
    },
    {
      label: "Bookings",
      href: "/builder/bookings",
      icon: KeyRound,
    },
    {
      label: "Reports & Analytics",
      href: "/builder/reports",
      icon: BarChart3,
    },
    {
      label: "Settings",
      href: "/builder/settings",
      icon: Settings,
    },
  ];

  const buyerNavItems: NavItem[] = [
    {
      label: "Projects",
      href: "/buyer",
      icon: Search,
    },
    {
      label: "My Holds",
      href: "/buyer/my-holds",
      icon: BookmarkCheck,
      badge: typeof liveHoldCount === "number" ? `${liveHoldCount}/2` : undefined,
    },
    {
      label: "Settings",
      href: "/buyer/settings",
      icon: Settings,
    },
  ];

  const navItems = isBuilder ? builderNavItems : buyerNavItems;

  function isActiveItem(item: NavItem): boolean {
    if (isBuilder) {
      if (item.label === "Overview" && pathname === "/builder") return true;
      if (
        item.label === "Projects" &&
        (pathname === "/builder/projects" || inBuilderProject)
      ) {
        return true;
      }
      if (
        item.label === "Towers & Inventory" &&
        pathname.startsWith("/builder/towers")
      ) {
        return true;
      }
      if (item.label === "Buyers" && pathname.startsWith("/builder/buyers")) return true;
      if (item.label === "Bookings" && pathname.startsWith("/builder/bookings")) return true;
      if (
        item.label === "Reports & Analytics" &&
        pathname.startsWith("/builder/reports")
      ) {
        return true;
      }
      if (item.label === "Settings" && pathname.startsWith("/builder/settings")) return true;
      return false;
    }
    if (item.label === "Projects") {
      return pathname === "/buyer" || pathname.startsWith("/buyer/projects");
    }
    if (item.label === "My Holds") {
      return pathname.startsWith("/buyer/my-holds") || pathname === "/my-holds";
    }
    if (item.label === "Settings") {
      return pathname.startsWith("/buyer/settings");
    }
    return false;
  }

  const initials = liveName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const renderSidebarBody = (isMobileDrawer = false) => {
    const showLabels = !collapsed || isMobileDrawer;

    return (
      <div className="flex h-full flex-col bg-[var(--bg-sidebar)] text-[var(--text-primary)]">
        {/* Brand Header */}
        <div
          className={`flex h-16 items-center border-b border-[var(--border-glass)] px-4 ${
            showLabels ? "justify-between" : "justify-center px-2"
          }`}
        >
          <Link
            href={homeHref}
            className="flex items-center gap-3 overflow-hidden transition-opacity hover:opacity-90"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-gradient-to-br from-[#16866A] to-[#1FA37F] text-white shadow-[0_6px_18px_rgba(22,134,106,0.28)]">
              <Building2 className="h-5 w-5" />
            </div>
            {showLabels && (
              <div className="min-w-0 leading-tight">
                <span className="block truncate text-[15px] font-semibold tracking-tight text-[var(--text-primary)]">
                  EstateFlow
                </span>
                <span className="block truncate text-[11px] font-medium text-[var(--text-secondary)]">
                  {isBuilder ? "Builder Studio" : "Buyer Portal"}
                </span>
              </div>
            )}
          </Link>

          {isMobileDrawer && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation drawer"
              className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-glass-hover)] hover:text-[var(--text-primary)]"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <div className="flex-1 overflow-y-auto overflow-x-visible px-3 py-4">
          {showLabels && (
            <p className="mb-2 px-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--text-secondary)] opacity-75">
              {isBuilder ? "Workspace" : "Portal"}
            </p>
          )}
          <nav className="space-y-1" aria-label="Sidebar navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActiveItem(item);
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  aria-label={item.label}
                  className={`group relative flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-[13px] font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16866A] ${
                    active
                      ? "border border-[#16866A]/25 bg-[#16866A]/[0.09] text-[var(--accent-primary)] shadow-xs"
                      : "border border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-glass-hover)] hover:text-[var(--text-primary)]"
                  } ${!showLabels ? "justify-center px-2" : ""}`}
                >
                  {active && (
                    <span className="absolute bottom-2 left-0 top-2 w-[3.5px] rounded-r-full bg-[#16866A]" />
                  )}
                  <Icon
                    className={`h-4 w-4 shrink-0 transition-colors ${
                      active
                        ? "text-[var(--accent-primary)]"
                        : "text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]"
                    }`}
                  />
                  {showLabels ? (
                    <>
                      <span className="flex-1 truncate">{item.label}</span>
                      {item.badge && (
                        <span className="rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-amber-300">
                          {item.badge}
                        </span>
                      )}
                    </>
                  ) : (
                    <span
                      role="tooltip"
                      className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-lg border border-[var(--border-glass-strong)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] opacity-0 shadow-xl transition-opacity group-hover:opacity-100"
                    >
                      {item.label}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Profile & Logout */}
        <div className="border-t border-[var(--border-glass)] p-3">
          {showLabels && (
            <div className="mb-2.5 flex items-center gap-2.5 rounded-[12px] border border-[var(--border-glass)] bg-[var(--bg-glass)] p-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#16866A]/15 text-xs font-bold text-[var(--accent-primary)]">
                {initials || "EF"}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                  {liveName}
                </p>
                <p className="truncate text-[11px] text-[var(--text-secondary)]">
                  {user.email}
                </p>
              </div>
              <span className="rounded-md border border-[var(--border-glass-strong)] bg-[var(--bg-glass)] px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-[var(--text-secondary)]">
                {user.role}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={() => setLogoutConfirmOpen(true)}
            disabled={loggingOut}
            aria-label="Logout"
            className={`group relative flex w-full items-center gap-2.5 rounded-[11px] border border-[var(--border-glass)] bg-[var(--bg-glass)] px-3 py-2 text-[13px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-glass-strong)] hover:bg-[var(--bg-glass-hover)] hover:text-[var(--text-primary)] disabled:opacity-50 ${
              !showLabels ? "justify-center px-2" : ""
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {showLabels ? (
              <span>{loggingOut ? "Signing out..." : "Logout"}</span>
            ) : (
              <span
                role="tooltip"
                className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-lg border border-[var(--border-glass-strong)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] opacity-0 shadow-xl transition-opacity group-hover:opacity-100"
              >
                Logout
              </span>
            )}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors duration-200">
      {/* Fixed Desktop / Tablet-Landscape Sidebar */}
      <aside
        data-collapsed={collapsed ? "true" : "false"}
        className={`fixed inset-y-0 left-0 z-40 hidden border-r border-[var(--border-glass)] transition-[width] duration-200 ease-out lg:block ${
          collapsed ? "w-[76px]" : "w-[248px]"
        }`}
      >
        {renderSidebarBody(false)}

        {/* Always-Visible Collapse / Expand Edge Button */}
        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="absolute -right-3 top-5 z-50 flex h-6 w-6 items-center justify-center rounded-full border border-[var(--border-glass-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)] shadow-md transition-colors hover:border-[#16866A] hover:text-[var(--accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16866A]"
        >
          {collapsed ? (
            <ChevronRight className="h-3.5 w-3.5" />
          ) : (
            <ChevronLeft className="h-3.5 w-3.5" />
          )}
        </button>
      </aside>

      {/* Mobile & Tablet Slide-In Navigation Drawer */}
      <div
        className={`fixed inset-0 z-50 lg:hidden ${
          mobileOpen ? "pointer-events-auto" : "pointer-events-none"
        }`}
        aria-hidden={!mobileOpen}
      >
        <div
          onClick={() => setMobileOpen(false)}
          className={`fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity duration-200 ${
            mobileOpen ? "opacity-100" : "opacity-0"
          }`}
        />
        <aside
          className={`fixed inset-y-0 left-0 w-[264px] border-r border-[var(--border-glass-strong)] shadow-2xl transition-transform duration-200 ease-out ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          {renderSidebarBody(true)}
        </aside>
      </div>

      {/* Main Content Area */}
      <div
        className={`flex min-h-screen flex-col transition-[padding] duration-200 ease-out ${
          collapsed ? "lg:pl-[76px]" : "lg:pl-[248px]"
        }`}
      >
        {/* Top Utility Header */}
        <header className="sticky top-0 z-30 border-b border-[var(--border-glass)] bg-[var(--bg-canvas)]/85 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
                className="inline-flex rounded-lg border border-[var(--border-glass)] bg-[var(--bg-glass)] p-2 text-[var(--text-primary)] hover:bg-[var(--bg-glass-hover)] lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>

              <Link
                href={homeHref}
                className="flex items-center gap-2 lg:hidden"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#527BFF] text-white">
                  <Building2 className="h-4 w-4" />
                </span>
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  EstateFlow
                </span>
              </Link>

              <nav className="hidden items-center gap-1.5 sm:flex">
                {isBuilder ? (
                  <Link
                    href="/builder"
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      pathname === "/builder" || inBuilderProject
                        ? "bg-[var(--bg-glass-hover)] text-[var(--text-primary)]"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <LayoutDashboard className="h-3.5 w-3.5 text-[#527BFF]" />
                    Dashboard
                  </Link>
                ) : (
                  <>
                    <Link
                      href="/buyer"
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        pathname === "/buyer" || pathname.startsWith("/buyer/projects")
                          ? "bg-[var(--bg-glass-hover)] text-[var(--text-primary)]"
                          : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      <Search className="h-3.5 w-3.5 text-[#527BFF]" />
                      Projects
                    </Link>
                    <Link
                      href="/buyer/my-holds"
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        pathname.startsWith("/buyer/my-holds") || pathname === "/my-holds"
                          ? "bg-[var(--bg-glass-hover)] text-[var(--text-primary)]"
                          : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      <BookmarkCheck className="h-3.5 w-3.5 text-amber-400" />
                      My Holds
                      {typeof liveHoldCount === "number" && (
                        <span className="rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-amber-300">
                          {liveHoldCount}/2
                        </span>
                      )}
                    </Link>
                  </>
                )}
              </nav>
            </div>

            <div className="flex items-center gap-2.5">
              {!isBuilder && typeof liveHoldCount === "number" && (
                <Link
                  href="/buyer/my-holds"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8AC42]/40 bg-[#E8AC42]/15 px-2.5 py-1 text-xs font-semibold tabular-nums text-[#A16B0B] sm:hidden"
                >
                  <BookmarkCheck className="h-3.5 w-3.5" />
                  {liveHoldCount}/2
                </Link>
              )}
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
                title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-glass)] bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] transition-colors hover:border-[#16866A]/40 hover:text-[var(--accent-primary)]"
              >
                {theme === "dark" ? (
                  <Sun className="h-4 w-4 text-[#E8AC42]" />
                ) : (
                  <Moon className="h-4 w-4 text-[#344054]" />
                )}
              </button>
              <span className="hidden text-xs font-medium text-[var(--text-secondary)] md:inline">
                {liveName}
              </span>
              <span className="rounded-full border border-[#16866A]/25 bg-[#16866A]/10 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-[var(--accent-primary)]">
                {user.role}
              </span>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

      {/* Logout Confirmation Dialog */}
      {logoutConfirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setLogoutConfirmOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-confirm-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-[18px] border border-[var(--border-glass-strong)] bg-[var(--bg-surface)] p-6 text-[var(--text-primary)] shadow-2xl"
          >
            <h3 id="logout-confirm-title" className="text-lg font-semibold">
              Sign out of EstateFlow?
            </h3>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              Your current session for <span className="font-medium text-[var(--text-primary)]">{user.email}</span> will be terminated.
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setLogoutConfirmOpen(false)}
                className="rounded-[11px] border border-[var(--border-glass)] bg-[var(--bg-glass)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-glass-hover)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmLogout}
                disabled={loggingOut}
                className="rounded-[11px] bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {loggingOut ? "Signing out..." : "Confirm Logout"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
