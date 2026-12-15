"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Building2,
  AlertCircle,
  Lock,
  Mail,
  User,
  Briefcase,
  UserCheck,
  ArrowRight,
} from "lucide-react";
import type { Role } from "@/types/inventory";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("BUYER");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Unable to create account");
        return;
      }

      const dest = json.user.role === "BUILDER" ? "/builder" : "/buyer";
      router.push(dest);
      router.refresh();
    } catch {
      setError("Network error during registration. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#08090B] px-4 py-12 text-[#F5F6F8]">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[14px] bg-gradient-to-br from-[#16866A] to-[#1FA37F] text-white shadow-[0_10px_28px_rgba(22,134,106,0.28)]">
            <Building2 className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-[26px] font-semibold tracking-tight text-[#F5F6F8]">
            Create an EstateFlow Account
          </h1>
          <p className="mt-1 text-sm text-[#9298A5]">
            Choose your portal role to get started
          </p>
        </div>

        <div className="glass-panel p-6 sm:p-8">
          {error && (
            <div className="mb-5 flex items-start gap-2 rounded-[12px] border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#9298A5]">
                Account Role
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole("BUYER")}
                  className={`flex flex-col items-start rounded-[12px] border p-3.5 text-left transition-all ${
                    role === "BUYER"
                      ? "border-[#527BFF] bg-[#527BFF]/12 ring-2 ring-[#527BFF]/20"
                      : "border-white/[0.09] bg-white/[0.03] hover:border-white/[0.18]"
                  }`}
                >
                  <UserCheck
                    className={`h-5 w-5 ${
                      role === "BUYER" ? "text-[#527BFF]" : "text-[#9298A5]"
                    }`}
                  />
                  <span className="mt-2 text-sm font-semibold text-[#F5F6F8]">
                    Buyer
                  </span>
                  <span className="text-[11px] text-[#9298A5]">
                    Explore &amp; hold units
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setRole("BUILDER")}
                  className={`flex flex-col items-start rounded-[12px] border p-3.5 text-left transition-all ${
                    role === "BUILDER"
                      ? "border-[#527BFF] bg-[#527BFF]/12 ring-2 ring-[#527BFF]/20"
                      : "border-white/[0.09] bg-white/[0.03] hover:border-white/[0.18]"
                  }`}
                >
                  <Briefcase
                    className={`h-5 w-5 ${
                      role === "BUILDER" ? "text-[#527BFF]" : "text-[#9298A5]"
                    }`}
                  />
                  <span className="mt-2 text-sm font-semibold text-[#F5F6F8]">
                    Builder
                  </span>
                  <span className="text-[11px] text-[#9298A5]">
                    Manage projects &amp; units
                  </span>
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#9298A5]">
                Full Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9298A5]" />
                <input
                  type="text"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  className="glass-input pl-10"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#9298A5]">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9298A5]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="glass-input pl-10"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#9298A5]">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9298A5]" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="glass-input pl-10"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-[12px] bg-[#527BFF] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#4169F0] disabled:opacity-50"
            >
              {loading ? "Creating Account..." : "Create Account"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>

        <p className="text-center text-sm text-[#9298A5]">
          Already registered?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#527BFF] hover:text-[#7a9aff]"
          >
            Sign in instead
          </Link>
        </p>
      </div>
    </div>
  );
}
