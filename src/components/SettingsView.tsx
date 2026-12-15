"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Monitor,
  Moon,
  Pencil,
  Shield,
  Sun,
  User,
  X,
} from "lucide-react";
import { useTheme, type ThemeMode } from "@/components/ThemeProvider";
import type { Role } from "@/types/inventory";

interface AccountProfile {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export function SettingsView() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [account, setAccount] = useState<AccountProfile | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [nameSuccess, setNameSuccess] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.user) {
          setAccount(json.user);
          setNameDraft(json.user.name);
        }
      })
      .catch(() => {});
  }, []);

  function startEditingName() {
    if (!account) return;
    setNameDraft(account.name);
    setNameError(null);
    setNameSuccess(null);
    setEditingName(true);
  }

  function cancelEditingName() {
    setEditingName(false);
    setNameError(null);
    if (account) setNameDraft(account.name);
  }

  async function handleSaveAccountName(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = nameDraft.trim();
    if (trimmed.length < 2) {
      setNameError("Account name must be at least 2 characters.");
      return;
    }
    if (trimmed.length > 80) {
      setNameError("Account name must be at most 80 characters.");
      return;
    }

    setSavingName(true);
    setNameError(null);
    setNameSuccess(null);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      const json = await res.json();
      if (!res.ok) {
        setNameError(json?.error || "Failed to update account name.");
        return;
      }
      if (json?.user) {
        setAccount(json.user);
        setNameDraft(json.user.name);
        setEditingName(false);
        setNameSuccess("Company / Account name updated.");
        window.dispatchEvent(
          new CustomEvent("estateflow:profile-updated", {
            detail: json.user.name,
          })
        );
        router.refresh();
      }
    } catch {
      setNameError("Network error while updating account name.");
    } finally {
      setSavingName(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (!currentPassword) {
      setPasswordError("Current password is required.");
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }
    if (currentPassword === newPassword) {
      setPasswordError("New password must be different from your current password.");
      return;
    }

    setSavingPassword(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setPasswordError(json?.error || "Failed to update password.");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordSuccess(json?.message || "Password updated successfully.");
    } catch {
      setPasswordError("Network error while updating password.");
    } finally {
      setSavingPassword(false);
    }
  }

  useEffect(() => {
    if (!confirmLogoutOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setConfirmLogoutOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmLogoutOpen]);

  async function handleLogoutConfirm() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setConfirmLogoutOpen(false);
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const themeOptions: {
    value: ThemeMode;
    title: string;
    subtitle: string;
    icon: typeof Moon;
    previewBg: string;
    previewSurface: string;
    previewText: string;
  }[] = [
    {
      value: "light",
      title: "Light Mode",
      subtitle: "Warm ivory & crisp white luxury palette with emerald accents",
      icon: Sun,
      previewBg: "bg-[#F8F6F0]",
      previewSurface: "bg-white border-slate-200/80",
      previewText: "text-[#344054]",
    },
    {
      value: "dark",
      title: "Dark Mode",
      subtitle: "Refined charcoal surfaces with emerald, amber, and coral highlights",
      icon: Moon,
      previewBg: "bg-[#121514]",
      previewSurface: "bg-[#1C2120] border-white/10",
      previewText: "text-[#F3F5F4]",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#527BFF]">
          Workspace Preferences
        </p>
        <h1 className="mt-1 text-[28px] font-semibold tracking-tight text-[var(--text-primary)]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Customize your visual theme, review account identity, and manage your active session.
        </p>
      </div>

      {/* Appearance & Theme Preview */}
      <section className="glass-panel p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Monitor className="h-5 w-5 text-[#527BFF]" />
            <div>
              <h2 className="text-[18px] font-semibold text-[var(--text-primary)]">
                Appearance
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Switch immediately between Dark Glassmorphism and Light Mode. Saved automatically across refreshes.
              </p>
            </div>
          </div>

          <span className="rounded-full border border-[#527BFF]/30 bg-[#527BFF]/10 px-3 py-1 text-xs font-semibold text-[#527BFF]">
            Current Theme: {theme === "dark" ? "Dark Mode" : "Light Mode"}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {themeOptions.map((opt) => {
            const Icon = opt.icon;
            const active = theme === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setTheme(opt.value)}
                aria-pressed={active}
                className={`flex flex-col rounded-[16px] border p-4 text-left transition-all ${
                  active
                    ? "border-[#527BFF] bg-[#527BFF]/[0.08] ring-2 ring-[#527BFF]/25"
                    : "border-[var(--border-glass)] bg-[var(--bg-glass)] hover:border-[var(--border-glass-strong)]"
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                    <Icon className="h-4 w-4 text-[#527BFF]" />
                    {opt.title}
                  </span>
                  {active && (
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#527BFF] text-white">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  {opt.subtitle}
                </p>

                {/* Live Theme Preview Box */}
                <div
                  className={`mt-4 rounded-[12px] border border-[var(--border-glass)] p-3 ${opt.previewBg}`}
                >
                  <div className="flex items-center gap-2">
                    <div className="h-2.5 w-2.5 rounded-full bg-[#527BFF]" />
                    <div className="h-2 w-16 rounded bg-slate-500/40" />
                  </div>
                  <div className="mt-2.5 grid grid-cols-3 gap-2">
                    <div className={`rounded-lg border p-2 ${opt.previewSurface}`}>
                      <div className="h-1.5 w-8 rounded bg-emerald-500/70" />
                      <div className={`mt-1.5 text-xs font-bold ${opt.previewText}`}>
                        31
                      </div>
                    </div>
                    <div className={`rounded-lg border p-2 ${opt.previewSurface}`}>
                      <div className="h-1.5 w-8 rounded bg-amber-500/70" />
                      <div className={`mt-1.5 text-xs font-bold ${opt.previewText}`}>
                        2
                      </div>
                    </div>
                    <div className={`rounded-lg border p-2 ${opt.previewSurface}`}>
                      <div className="h-1.5 w-8 rounded bg-rose-500/70" />
                      <div className={`mt-1.5 text-xs font-bold ${opt.previewText}`}>
                        7
                      </div>
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Account Settings */}
      <section className="glass-panel p-6">
        <div className="flex items-center gap-2.5">
          <User className="h-5 w-5 text-[#527BFF]" />
          <div>
            <h2 className="text-[18px] font-semibold text-[var(--text-primary)]">
              Account Settings
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Verified account details synced from your active PostgreSQL user record.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-[14px] border border-[var(--border-glass)] bg-[var(--bg-glass)] p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                Company / Account Name
              </p>
              {account && !editingName && (
                <button
                  type="button"
                  onClick={startEditingName}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-glass)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[#527BFF]/40 hover:text-[var(--text-primary)]"
                >
                  <Pencil className="h-3 w-3" />
                  Edit
                </button>
              )}
            </div>

            {editingName ? (
              <form onSubmit={handleSaveAccountName} className="mt-2 space-y-2">
                <input
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      e.preventDefault();
                      cancelEditingName();
                    }
                  }}
                  aria-label="Company / Account Name"
                  maxLength={80}
                  autoFocus
                  className="w-full rounded-[10px] border border-[var(--border-glass-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm font-medium text-[var(--text-primary)] outline-none focus:border-[#527BFF] focus:ring-2 focus:ring-[#527BFF]/25"
                />
                {nameError && (
                  <p className="text-xs text-rose-400">{nameError}</p>
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={savingName}
                    className="inline-flex items-center gap-1 rounded-[9px] bg-[#527BFF] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#4169EE] disabled:opacity-50"
                  >
                    <Check className="h-3.5 w-3.5" />
                    {savingName ? "Saving..." : "Save"}
                  </button>
                  <button
                    type="button"
                    onClick={cancelEditingName}
                    disabled={savingName}
                    className="inline-flex items-center gap-1 rounded-[9px] border border-[var(--border-glass)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-50"
                  >
                    <X className="h-3.5 w-3.5" />
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <>
                <p className="mt-1.5 text-sm font-semibold text-[var(--text-primary)]">
                  {account?.name ?? "Loading..."}
                </p>
                {nameSuccess && (
                  <p className="mt-1.5 text-xs text-emerald-400">{nameSuccess}</p>
                )}
              </>
            )}
          </div>

          <div className="rounded-[14px] border border-[var(--border-glass)] bg-[var(--bg-glass)] p-4">
            <p className="text-xs font-medium text-[var(--text-secondary)]">
              Email Address
            </p>
            <p className="mt-1.5 text-sm font-semibold text-[var(--text-primary)]">
              {account?.email ?? "Loading..."}
            </p>
          </div>

          <div className="rounded-[14px] border border-[var(--border-glass)] bg-[var(--bg-glass)] p-4">
            <p className="text-xs font-medium text-[var(--text-secondary)]">
              Account Role
            </p>
            <p className="mt-1.5 text-sm font-semibold text-[#527BFF]">
              {account?.role ?? "—"}
            </p>
          </div>
        </div>

        {/* Change Password Form */}
        <div className="mt-5 rounded-[14px] border border-[var(--border-glass)] bg-[var(--bg-glass)] p-5">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-[#527BFF]" />
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Change Password
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Verify your current password to set a new password (minimum 6 characters).
              </p>
            </div>
          </div>

          <form onSubmit={handleChangePassword} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label
                  htmlFor="current-password"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Current Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="current-password"
                    type={showCurrentPassword ? "text" : "password"}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    autoComplete="current-password"
                    placeholder="Enter current password"
                    className="w-full rounded-[10px] border border-[var(--border-glass-strong)] bg-[var(--bg-surface)] py-2 pl-3 pr-9 text-sm text-[var(--text-primary)] outline-none focus:border-[#527BFF] focus:ring-2 focus:ring-[#527BFF]/25"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword((prev) => !prev)}
                    aria-label={showCurrentPassword ? "Hide current password" : "Show current password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    {showCurrentPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="new-password"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  New Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="new-password"
                    type={showNewPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    autoComplete="new-password"
                    placeholder="At least 6 characters"
                    className="w-full rounded-[10px] border border-[var(--border-glass-strong)] bg-[var(--bg-surface)] py-2 pl-3 pr-9 text-sm text-[var(--text-primary)] outline-none focus:border-[#527BFF] focus:ring-2 focus:ring-[#527BFF]/25"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    aria-label={showNewPassword ? "Hide new password" : "Show new password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    {showNewPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="confirm-password"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Confirm New Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                    placeholder="Re-enter new password"
                    className="w-full rounded-[10px] border border-[var(--border-glass-strong)] bg-[var(--bg-surface)] py-2 pl-3 pr-9 text-sm text-[var(--text-primary)] outline-none focus:border-[#527BFF] focus:ring-2 focus:ring-[#527BFF]/25"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {passwordError && (
              <p className="text-xs font-medium text-rose-400" role="alert">
                {passwordError}
              </p>
            )}
            {passwordSuccess && (
              <p className="text-xs font-medium text-emerald-400" role="status">
                {passwordSuccess}
              </p>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingPassword}
                className="inline-flex items-center gap-1.5 rounded-[11px] bg-[#527BFF] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#4169EE] disabled:opacity-50"
              >
                <Lock className="h-3.5 w-3.5" />
                {savingPassword ? "Updating Password..." : "Update Password"}
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Session Management */}
      <section className="glass-panel flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[var(--border-glass-strong)] bg-[var(--bg-glass)] text-[#527BFF]">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-[18px] font-semibold text-[var(--text-primary)]">
              Session Management
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Authenticated via HTTP-only signed session cookie. Terminating your session redirects to login.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setConfirmLogoutOpen(true)}
          className="inline-flex shrink-0 items-center gap-2 rounded-[12px] border border-rose-500/35 bg-rose-500/12 px-4 py-2.5 text-sm font-semibold text-rose-300 transition-colors hover:bg-rose-500/20"
        >
          <LogOut className="h-4 w-4" />
          Logout Session
        </button>
      </section>

      {/* Logout Confirmation Dialog */}
      {confirmLogoutOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setConfirmLogoutOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-logout-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-[18px] border border-[var(--border-glass-strong)] bg-[var(--bg-surface)] p-6 text-[var(--text-primary)] shadow-2xl"
          >
            <h3 id="settings-logout-title" className="text-lg font-semibold">
              Confirm Session Logout
            </h3>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              Are you sure you want to end your current session and return to the login screen?
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmLogoutOpen(false)}
                className="rounded-[11px] border border-[var(--border-glass)] bg-[var(--bg-glass)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleLogoutConfirm}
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
