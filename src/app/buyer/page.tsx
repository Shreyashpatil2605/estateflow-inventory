"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Building2,
  Calendar,
  MapPin,
  Search,
  ArrowRight,
  AlertCircle,
} from "lucide-react";
import { ProjectCoverImage } from "@/components/ProjectCoverImage";
import { formatCompactCurrency, formatDate } from "@/lib/format";
import type { ProjectSummary } from "@/types/inventory";

export default function BuyerDashboardPage() {
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProjects = useCallback(async (searchTerm: string) => {
    setLoading(true);
    setError(null);
    try {
      const qs = searchTerm.trim()
        ? `?q=${encodeURIComponent(searchTerm.trim())}`
        : "";
      const res = await fetch(`/api/projects${qs}`);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to load projects.");
        return;
      }
      setProjects(json.projects);
    } catch {
      setError("Network error while loading projects.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProjects("");
  }, [loadProjects]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    loadProjects(query);
  }

  return (
    <div className="space-y-8">
      {/* Header & Search */}
      <div className="glass-panel flex flex-col justify-between gap-4 p-6 md:flex-row md:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#527BFF]">
            Residential Discovery
          </p>
          <h1 className="mt-1 text-[28px] font-semibold tracking-tight text-[#F5F6F8]">
            Explore Residential Projects
          </h1>
          <p className="mt-1 text-sm text-[#9298A5]">
            Browse verified builder developments, inspect live floor-by-floor unit availability, and place up to 2 simultaneous unit holds.
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex w-full gap-2 md:w-80">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9298A5]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search city, area, or project..."
              className="glass-input pl-9"
            />
          </div>
          <button
            type="submit"
            className="rounded-[12px] bg-[#527BFF] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#4169F0]"
          >
            Search
          </button>
        </form>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-[14px] border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-80 animate-pulse rounded-[20px] border border-white/[0.08] bg-white/[0.04]"
            />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="rounded-[20px] border border-dashed border-white/[0.14] bg-white/[0.03] p-12 text-center">
          <Building2 className="mx-auto h-10 w-10 text-[#9298A5]" />
          <h3 className="mt-3 text-base font-semibold text-[#F5F6F8]">
            No matching projects found
          </h3>
          <p className="mt-1 text-sm text-[#9298A5]">
            Try clearing your search filter or check back later for new listings.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <div
              key={project.id}
              className="group flex flex-col overflow-hidden rounded-[20px] border border-white/[0.09] bg-[#121419]/90 backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-[#527BFF]/45"
            >
              <div className="relative h-48 w-full overflow-hidden bg-[#0D0E11]">
                <ProjectCoverImage
                  src={project.coverImage}
                  alt={project.name}
                  className="h-full w-full object-cover opacity-90 transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#121419] via-transparent to-transparent" />
                <div className="absolute left-3 top-3 rounded-full border border-emerald-500/35 bg-[#0D0E11]/85 px-3 py-1 text-xs font-semibold text-emerald-300 backdrop-blur-md">
                  {project.availableUnits} Available Unit
                  {project.availableUnits === 1 ? "" : "s"}
                </div>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <h2 className="text-lg font-semibold text-[#F5F6F8]">
                  {project.name}
                </h2>
                <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-[#9298A5]">
                  <MapPin className="h-3.5 w-3.5 text-[#527BFF]" />
                  {project.area}, {project.city}
                </p>

                <p className="mt-3 line-clamp-2 text-sm text-[#9298A5]">
                  {project.description}
                </p>

                <div className="mt-4 grid grid-cols-2 gap-3 rounded-[12px] border border-white/[0.07] bg-white/[0.03] p-3">
                  <div>
                    <span className="block text-[11px] font-medium text-[#9298A5]">
                      Starting Price
                    </span>
                    <span className="text-sm font-semibold tabular-nums text-[#F5F6F8]">
                      {project.startingPrice !== null
                        ? formatCompactCurrency(project.startingPrice)
                        : "On Request"}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] font-medium text-[#9298A5]">
                      Possession
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#F5F6F8]">
                      <Calendar className="h-3 w-3 text-[#9298A5]" />
                      {formatDate(project.possessionDate)}
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-white/[0.08] pt-4">
                  <span className="text-xs font-medium text-[#9298A5]">
                    {project.towerCount} Tower{project.towerCount === 1 ? "" : "s"} ·{" "}
                    {project.totalUnits} Total Units
                  </span>
                  <Link
                    href={`/buyer/projects/${project.id}`}
                    className="inline-flex items-center gap-1.5 rounded-[11px] bg-[#527BFF] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#4169F0]"
                  >
                    View Details
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
