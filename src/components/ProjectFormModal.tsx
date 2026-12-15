"use client";

import { useEffect, useState } from "react";
import { AlertCircle, X } from "lucide-react";

export interface ProjectFormInitial {
  id: string;
  name: string;
  city: string;
  area: string;
  description: string;
  possessionDate: string;
  coverImage: string | null;
}

interface ProjectFormModalProps {
  open: boolean;
  initialData?: ProjectFormInitial | null;
  onClose: () => void;
  onSaved: () => Promise<void> | void;
}

export function ProjectFormModal({
  open,
  initialData,
  onClose,
  onSaved,
}: ProjectFormModalProps) {
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [area, setArea] = useState("");
  const [description, setDescription] = useState("");
  const [possessionDate, setPossessionDate] = useState("");
  const [coverImage, setCoverImage] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      if (initialData) {
        setName(initialData.name);
        setCity(initialData.city);
        setArea(initialData.area);
        setDescription(initialData.description);
        setPossessionDate(initialData.possessionDate.slice(0, 10));
        setCoverImage(initialData.coverImage ?? "");
      } else {
        setName("");
        setCity("");
        setArea("");
        setDescription("");
        setPossessionDate("2028-06-30");
        setCoverImage("");
      }
      setError(null);
    }
  }, [open, initialData]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const endpoint = initialData
        ? `/api/projects/${initialData.id}`
        : "/api/projects";
      const method = initialData ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          city,
          area,
          description,
          possessionDate,
          coverImage: coverImage.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to save project.");
        return;
      }

      await onSaved();
      onClose();
    } catch {
      setError("Network error while saving project.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 !mt-0 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-form-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg overflow-hidden rounded-[20px] border border-white/[0.12] bg-[#121419] text-[#F5F6F8] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#0D0E11] px-6 py-4">
          <h3
            id="project-form-modal-title"
            className="text-lg font-semibold text-[#F5F6F8]"
          >
            {initialData ? "Edit Project Details" : "Create New Project"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close project modal"
            className="rounded-lg p-1 text-[#9298A5] transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div className="flex items-start gap-2 rounded-[12px] border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#9298A5]">
              Project Name
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Green Valley Residency"
              className="glass-input"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#9298A5]">
                City
              </label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g., Pune, Maharashtra"
                className="glass-input"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#9298A5]">
                Area / Locality
              </label>
              <input
                type="text"
                required
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="e.g., Baner"
                className="glass-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#9298A5]">
                Possession Date
              </label>
              <input
                type="date"
                required
                value={possessionDate}
                onChange={(e) => setPossessionDate(e.target.value)}
                className="glass-input"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#9298A5]">
                Cover Image URL (Optional)
              </label>
              <input
                type="text"
                value={coverImage}
                onChange={(e) => setCoverImage(e.target.value)}
                placeholder="/images/green-valley.svg or https://..."
                className="glass-input"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#9298A5]">
              Description
            </label>
            <textarea
              required
              minLength={10}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe amenities, connectivity, and residential configurations..."
              className="glass-input"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-white/[0.08] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-[12px] border border-white/[0.1] bg-white/[0.04] px-4 py-2 text-sm font-medium text-[#F5F6F8] transition-colors hover:bg-white/[0.08]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-[12px] bg-[#527BFF] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#4169F0] disabled:opacity-50"
            >
              {saving
                ? "Saving..."
                : initialData
                ? "Update Project"
                : "Create Project"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
