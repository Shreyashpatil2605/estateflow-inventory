export const DEFAULT_PROJECT_IMAGE = "/images/green-valley.svg";

export const MAX_PROJECT_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

export const ALLOWED_IMAGE_EXTENSIONS = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
]);

export function getImageExtension(filename: string, mimeType: string): string | null {
  const lower = filename.toLowerCase();
  const dotIdx = lower.lastIndexOf(".");
  const ext = dotIdx >= 0 ? lower.slice(dotIdx) : "";
  if (ALLOWED_IMAGE_EXTENSIONS.has(ext)) {
    return ext === ".jpeg" ? ".jpg" : ext;
  }
  if (mimeType === "image/jpeg" || mimeType === "image/jpg") return ".jpg";
  if (mimeType === "image/png") return ".png";
  if (mimeType === "image/webp") return ".webp";
  return null;
}

export function validateProjectImageFile(file: {
  name: string;
  type: string;
  size: number;
}): string | null {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type.toLowerCase())) {
    const ext = getImageExtension(file.name, "");
    if (!ext) {
      return "Unsupported file format. Please upload a JPG, JPEG, PNG, or WEBP image.";
    }
  }
  if (file.size <= 0) {
    return "Selected image file is empty.";
  }
  if (file.size > MAX_PROJECT_IMAGE_BYTES) {
    return "Image exceeds the 5 MB maximum file size.";
  }
  return null;
}
