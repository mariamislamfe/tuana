"use server";

import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/require-admin";
import { UPLOAD_DIR } from "@/lib/server/persist";
import { hasSupabase, supabaseEnv } from "@/lib/db/env";
import { serviceClient } from "@/lib/db/supabase-backend";
import { saveSiteContent, resetSiteContent } from "@/lib/content/site-content";
import type { SiteContent } from "@/lib/content/types";

const EDITABLE: (keyof SiteContent)[] = [
  "brand", "announcement", "nav", "home", "footer", "productPage",
  "about", "shipping", "returns", "contact", "privacy", "terms", "seo",
];

export interface ActionResult {
  ok: boolean;
  message?: string;
  url?: string;
}

/** Saves the given top-level sections (each one replaces the stored copy). */
export async function saveContentAction(patch: Partial<SiteContent>): Promise<ActionResult> {
  await requireAdmin();
  const clean: Partial<SiteContent> = {};
  for (const key of EDITABLE) {
    if (key in patch) (clean as Record<string, unknown>)[key] = patch[key];
  }
  await saveSiteContent(clean);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function resetContentAction(): Promise<ActionResult> {
  await requireAdmin();
  await resetSiteContent();
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Formats sharp may read, checked from the file's own bytes (not the name or the type the browser reports). */
const IMAGE_FORMATS = new Set(["jpeg", "png", "webp", "avif", "heif", "gif"]);
const MAX_BYTES = 15 * 1024 * 1024;
const MAX_SIDE = 2000;

/**
 * Stores an uploaded image (Supabase Storage bucket `media`, or data/uploads
 * locally) and returns its public URL. Every image is re-encoded as WebP, at
 * most 2000px on its longest side, so phone photos straight from the camera
 * don't slow the store down. Anything that isn't really an image is refused.
 */
export async function uploadImageAction(formData: FormData): Promise<ActionResult> {
  await requireAdmin();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "Choose an image first." };
  if (file.size > MAX_BYTES) return { ok: false, message: "Image is larger than 15MB." };

  const input = Buffer.from(await file.arrayBuffer());
  let format: string | undefined;
  try {
    format = (await sharp(input).metadata()).format;
  } catch {
    format = undefined;
  }
  if (!format || !IMAGE_FORMATS.has(format)) return { ok: false, message: "That file isn't an image. Use a JPG, PNG, WebP, AVIF, HEIC or GIF." };

  let body: Buffer;
  try {
    body = await sharp(input, { animated: format === "gif" || format === "webp" })
      .rotate()
      .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();
  } catch {
    return { ok: false, message: "Couldn't read this image. Try saving it as JPG or PNG first." };
  }

  const name = `${Date.now()}-${randomUUID().slice(0, 8)}.webp`;

  if (hasSupabase()) {
    const sb = serviceClient();
    const { error } = await sb.storage.from("media").upload(name, body, { contentType: "image/webp" });
    if (error) return { ok: false, message: `Upload failed: ${error.message}` };
    return { ok: true, url: sb.storage.from("media").getPublicUrl(name).data.publicUrl };
  }

  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  fs.writeFileSync(path.join(UPLOAD_DIR, name), body);
  return { ok: true, url: `/uploads/${name}` };
}

const VIDEO_EXT: Record<string, string> = { "video/mp4": ".mp4", "video/webm": ".webm", "video/quicktime": ".mov" };
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

/**
 * With Supabase: a one-time signed link the browser uploads the video to
 * directly, so big files never pass through the web server (Vercel refuses
 * request bodies over 4.5MB). Without Supabase it answers `direct: true` and
 * the dashboard falls back to uploadVideoAction.
 */
export async function prepareVideoUploadAction(input: { type: string; size: number }): Promise<ActionResult & { direct?: boolean; uploadUrl?: string; apiKey?: string }> {
  await requireAdmin();
  if (!hasSupabase()) return { ok: false, direct: true };
  if (!VIDEO_EXT[input.type]) return { ok: false, message: "Use an MP4, WebM or MOV video." };
  if (!(input.size > 0) || input.size > MAX_VIDEO_BYTES) return { ok: false, message: "Video is larger than 50MB — compress it or paste a link instead." };

  const name = `${Date.now()}-${randomUUID().slice(0, 8)}${VIDEO_EXT[input.type]}`;
  const bucket = serviceClient().storage.from("media");
  const { data, error } = await bucket.createSignedUploadUrl(name);
  if (error || !data) return { ok: false, message: `Upload failed: ${error?.message ?? "no upload link"}` };
  return { ok: true, uploadUrl: data.signedUrl, apiKey: supabaseEnv.anonKey(), url: bucket.getPublicUrl(name).data.publicUrl };
}

/** Stores an uploaded video (Supabase Storage `media` bucket, or data/uploads locally) and returns its URL. */
export async function uploadVideoAction(formData: FormData): Promise<ActionResult> {
  await requireAdmin();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "Choose a video first." };
  if (!VIDEO_EXT[file.type]) return { ok: false, message: "Use an MP4, WebM or MOV video." };
  if (file.size > MAX_VIDEO_BYTES) return { ok: false, message: "Video is larger than 50MB — compress it or paste a link instead." };

  const name = `${Date.now()}-${randomUUID().slice(0, 8)}${VIDEO_EXT[file.type]}`;

  if (hasSupabase()) {
    const sb = serviceClient();
    const { error } = await sb.storage.from("media").upload(name, Buffer.from(await file.arrayBuffer()), { contentType: file.type });
    if (error) return { ok: false, message: `Upload failed: ${error.message}` };
    return { ok: true, url: sb.storage.from("media").getPublicUrl(name).data.publicUrl };
  }

  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  fs.writeFileSync(path.join(UPLOAD_DIR, name), Buffer.from(await file.arrayBuffer()));
  return { ok: true, url: `/uploads/${name}` };
}
