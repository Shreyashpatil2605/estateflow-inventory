import { randomUUID } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { ApiError, handleApiError } from "@/lib/api-response";
import {
  getImageExtension,
  validateProjectImageFile,
} from "@/lib/project-images";

const BUCKET_NAME = "project-images";

async function uploadToSupabaseStorage(
  supabaseUrl: string,
  serviceRoleKey: string,
  objectPath: string,
  buffer: Buffer,
  contentType: string
): Promise<string> {
  const baseUrl = supabaseUrl.replace(/\/+$/, "");
  const uploadUrl = `${baseUrl}/storage/v1/object/${BUCKET_NAME}/${objectPath}`;

  let res = await fetch(uploadUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${serviceRoleKey}`,
      apikey: serviceRoleKey,
      "Content-Type": contentType,
      "x-upsert": "true",
    },
    body: new Uint8Array(buffer),
  });

  if (!res.ok) {
    const errText = await res.text();
    // Auto-create public bucket if it doesn't exist yet
    if (res.status === 404 || errText.toLowerCase().includes("bucket")) {
      const bucketRes = await fetch(`${baseUrl}/storage/v1/bucket`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${serviceRoleKey}`,
          apikey: serviceRoleKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: BUCKET_NAME,
          name: BUCKET_NAME,
          public: true,
        }),
      });

      if (bucketRes.ok || bucketRes.status === 409) {
        res = await fetch(uploadUrl, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${serviceRoleKey}`,
            apikey: serviceRoleKey,
            "Content-Type": contentType,
            "x-upsert": "true",
          },
          body: new Uint8Array(buffer),
        });
      }
    }
  }

  if (!res.ok) {
    const details = await res.text();
    throw new ApiError(
      502,
      `Supabase Storage upload failed: ${details || res.statusText}`
    );
  }

  return `${baseUrl}/storage/v1/object/public/${BUCKET_NAME}/${objectPath}`;
}

export async function POST(req: NextRequest) {
  try {
    await requireRole("BUILDER", req);

    const formData = await req.formData();
    const fileEntry = formData.get("file");

    if (!(fileEntry instanceof File)) {
      throw new ApiError(400, "Please attach an image file under the 'file' field.");
    }

    const validationError = validateProjectImageFile({
      name: fileEntry.name,
      type: fileEntry.type,
      size: fileEntry.size,
    });
    if (validationError) {
      throw new ApiError(400, validationError);
    }

    const ext = getImageExtension(fileEntry.name, fileEntry.type);
    if (!ext) {
      throw new ApiError(
        400,
        "Unsupported file format. Allowed formats: JPG, JPEG, PNG, WEBP."
      );
    }

    const contentType =
      fileEntry.type && fileEntry.type.startsWith("image/")
        ? fileEntry.type
        : ext === ".png"
        ? "image/png"
        : ext === ".webp"
        ? "image/webp"
        : "image/jpeg";

    const arrayBuffer = await fileEntry.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const filename = `project-${Date.now()}-${randomUUID()}${ext}`;

    const supabaseUrl =
      process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (supabaseUrl && serviceRoleKey) {
      const publicUrl = await uploadToSupabaseStorage(
        supabaseUrl,
        serviceRoleKey,
        filename,
        buffer,
        contentType
      );
      return NextResponse.json({ url: publicUrl, storage: "supabase" });
    }

    if (process.env.VERCEL) {
      throw new ApiError(
        503,
        "Supabase Storage is not configured. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel Environment Variables to enable cloud image uploads."
      );
    }

    const uploadDir = path.join(process.cwd(), "public", "uploads", "projects");
    try {
      await mkdir(uploadDir, { recursive: true });
      await writeFile(path.join(uploadDir, filename), buffer);
    } catch {
      throw new ApiError(
        503,
        "Local upload directory is not writable. Configure SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY for Supabase Storage."
      );
    }

    return NextResponse.json({
      url: `/uploads/projects/${filename}`,
      storage: "local",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
