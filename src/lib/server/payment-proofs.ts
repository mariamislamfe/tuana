import "server-only";
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { hasSupabase } from "@/lib/db/env";
import { serviceClient } from "@/lib/db/supabase-backend";
import { DATA_DIR } from "./persist";

/**
 * Transfer screenshots customers upload at checkout. They show names, phone
 * numbers and amounts, so they live in a PRIVATE bucket (or data/ locally)
 * and are only ever served to a signed-in admin.
 */
const BUCKET = "payment-proofs";
const LOCAL_DIR = path.join(DATA_DIR, "payment-proofs");
export const MAX_PROOF_BYTES = 10 * 1024 * 1024;
const FORMATS = new Set(["jpeg", "png", "webp", "avif", "heif", "gif"]);
const ID = /^[0-9a-f-]{36}\.webp$/;

export const isProofId = (id: unknown): id is string => typeof id === "string" && ID.test(id);

export type SaveProofResult = { ok: true; id: string } | { ok: false; message: string };

export async function saveProof(input: Buffer): Promise<SaveProofResult> {
  if (input.length > MAX_PROOF_BYTES) return { ok: false, message: "The screenshot is larger than 10MB." };
  let format: string | undefined;
  try {
    format = (await sharp(input).metadata()).format;
  } catch {
    format = undefined;
  }
  if (!format || !FORMATS.has(format)) return { ok: false, message: "That file isn't an image. Upload a screenshot (JPG or PNG)." };

  let body: Buffer;
  try {
    body = await sharp(input).rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
  } catch {
    return { ok: false, message: "Couldn't read this image. Try another screenshot." };
  }

  const id = `${randomUUID()}.webp`;
  if (!hasSupabase()) {
    await fs.promises.mkdir(LOCAL_DIR, { recursive: true });
    await fs.promises.writeFile(path.join(LOCAL_DIR, id), body);
    return { ok: true, id };
  }

  const storage = serviceClient().storage;
  let { error } = await storage.from(BUCKET).upload(id, body, { contentType: "image/webp" });
  if (error && /not found/i.test(error.message)) {
    // First upload ever: make the private bucket, then try again.
    await storage.createBucket(BUCKET, { public: false, fileSizeLimit: MAX_PROOF_BYTES, allowedMimeTypes: ["image/webp"] });
    ({ error } = await storage.from(BUCKET).upload(id, body, { contentType: "image/webp" }));
  }
  if (error) return { ok: false, message: "Couldn't upload the screenshot. Try again." };
  return { ok: true, id };
}

export async function proofExists(id: string): Promise<boolean> {
  if (!isProofId(id)) return false;
  if (!hasSupabase()) return fs.existsSync(path.join(LOCAL_DIR, id));
  const { data, error } = await serviceClient().storage.from(BUCKET).list("", { search: id, limit: 1 });
  return !error && (data ?? []).some((f) => f.name === id);
}

export async function readProof(id: string): Promise<Buffer | null> {
  if (!isProofId(id)) return null;
  if (!hasSupabase()) return fs.promises.readFile(path.join(LOCAL_DIR, id)).catch(() => null);
  const { data, error } = await serviceClient().storage.from(BUCKET).download(id);
  if (error || !data) return null;
  return Buffer.from(await data.arrayBuffer());
}
