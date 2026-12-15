"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ImagePlus,
  RefreshCw,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { ProjectCoverImage } from "@/components/ProjectCoverImage";
import { validateProjectImageFile } from "@/lib/project-images";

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
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [area, setArea] = useState("");
  const [description, setDescription] = useState("");
  const [possessionDate, setPossessionDate] = useState("");
  const [coverImage, setCoverImage] = useState("");
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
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
      setUploading(false);
      setDragActive(false);
    }
  }, [open, initialData]);

  if (!open) return null;

  async function handleFileUpload(file: File) {
    const clientError = validateProjectImageFile({
      name: file.name,
      type: file.type,
      size: file.size,
    });
    if (clientError) {
      setError(clientError);
      return;
    }

    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/projects/upload-image", {
        method: "POST",
        body: formData,
      });
      const rawText = await res.text();
      let json: { url?: string; error?: string } = {};
      if (rawText) {
        try {
          json = JSON.parse(rawText) as { url?: string; error?: string };
        } catch {
          json = {};
        }
      }
      if (!res.ok) {
        setError(
          json.error ||
            `Failed to upload project image (HTTP ${res.status}${
              res.status === 413 ? ": image exceeds server payload limit" : ""
            }).`
        );
        return;
      }
      if (json.url) {
        setCoverImage(json.url);
      } else {
        setError("Upload succeeded but server did not return an image URL.");
      }
    } catch {
      setError("Network error while uploading building image.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      void handleFileUpload(file);
    }
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFileUpload(file);
    }
  }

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

  const hasCustomImage = coverImage.trim().length > 0;

  return (
    <div
      className="fixed inset-0 z-50 !mt-0 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-form-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-[20px] border border-[var(--border-glass-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--border-glass)] bg-[var(--bg-sidebar)] px-6 py-4">
          <h3
            id="project-form-modal-title"
            className="text-lg font-semibold text-[var(--text-primary)]"
          >
            {initialData ? "Edit Project Details" : "Create New Project"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close project modal"
            className="rounded-lg p-1 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-glass-hover)] hover:text-[var(--text-primary)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div className="flex items-start gap-2 rounded-[12px] border border-[#F07859]/35 bg-[#F07859]/12 p-3 text-sm text-[#C84E2F] dark:text-[#F69B84]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Building Image Upload & Preview */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-[var(--text-secondary)]">
                Building Cover Image
              </label>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  hasCustomImage
                    ? "bg-[#16866A]/15 text-[#16866A]"
                    : "bg-[var(--bg-glass-hover)] text-[var(--text-secondary)]"
                }`}
              >
                {hasCustomImage ? "Custom Image" : "Default Fallback Active"}
              </span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`overflow-hidden rounded-[16px] border-2 border-dashed transition-colors ${
                dragActive
                  ? "border-[#16866A] bg-[#16866A]/[0.07]"
                  : "border-[var(--border-glass-strong)] bg-[var(--bg-surface-elevated)]"
              }`}
            >
              <div className="relative h-44 w-full overflow-hidden bg-slate-900/10">
                <ProjectCoverImage
                  src={hasCustomImage ? coverImage : null}
                  alt={name || "Project preview"}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/75 via-black/40 to-transparent p-3">
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#16866A] px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#116B54] disabled:opacity-50"
                  >
                    {uploading ? (
                      <>
                        <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                        Uploading...
                      </>
                    ) : hasCustomImage ? (
                      <>
                        <ImagePlus className="h-3.5 w-3.5" />
                        Replace Image
                      </>
                    ) : (
                      <>
                        <UploadCloud className="h-3.5 w-3.5" />
                        Upload Building Image
                      </>
                    )}
                  </button>

                  {hasCustomImage && (
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => setCoverImage("")}
                      className="inline-flex items-center gap-1 rounded-[10px] border border-white/20 bg-black/55 px-2.5 py-1.5 text-xs font-semibold text-white backdrop-blur-xs transition-colors hover:bg-rose-600/90 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 text-[11px] text-[var(--text-secondary)]">
                <span>Drag &amp; drop or click Upload · JPG, JPEG, PNG, WEBP</span>
                <span>Max 5 MB</span>
              </div>
            </div>

            <div className="mt-2">
              <input
                type="text"
                value={coverImage}
                onChange={(e) => setCoverImage(e.target.value)}
                placeholder="Or paste an image URL (https://...)"
                aria-label="Cover Image URL"
                className="glass-input py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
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
              <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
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
              <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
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

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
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
            <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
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

          <div className="flex items-center justify-end gap-3 border-t border-[var(--border-glass)] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-[12px] border border-[var(--border-glass-strong)] bg-[var(--bg-glass)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-glass-hover)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="rounded-[12px] bg-[#16866A] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#116B54] disabled:opacity-50"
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
