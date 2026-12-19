"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/require-admin";
import { updateStoreSettings } from "@/lib/services/settings-service";
import { hasSupabase } from "@/lib/db/env";
import { fileDb } from "@/lib/db/file-backend";
import { supabaseDb } from "@/lib/db/supabase-backend";
import { supabaseEnv } from "@/lib/db/env";
import { supabaseServer } from "@/lib/supabase/server";
import { createClient } from "@supabase/supabase-js";
import { parsePixelIds } from "@/lib/data/store-settings";
import { findAdminById, setAdminPassword, verifyAdminPassword } from "@/lib/auth/admin-users";
import { rateLimit, resetRateLimit } from "@/lib/server/rate-limit";
import { addTeamMember, removeTeamMember } from "@/lib/auth/admin-team";

export type ActionResult = { ok: true; message?: string } | { ok: false; message: string };

export async function updateStoreSettingsAction(formData: FormData): Promise<ActionResult> {
  await requireAdmin();

  const num = (key: string) => {
    const n = Number(formData.get(key) ?? 0);
    return Number.isFinite(n) && n >= 0 ? n : null;
  };
  const numbers = {
    freeShippingThreshold: num("freeShippingThreshold"),
    flatShippingRate: num("flatShippingRate"),
    taxRate: num("taxRate"),
    lowStockThreshold: num("lowStockThreshold"),
  };
  if (Object.values(numbers).some((n) => n === null)) return { ok: false, message: "Shipping, tax and stock values must be 0 or more." };

  const meta = parsePixelIds(String(formData.get("metaPixelIds") ?? ""), "meta");
  if ("error" in meta) return { ok: false, message: meta.error };
  const tiktok = parsePixelIds(String(formData.get("tiktokPixelIds") ?? ""), "tiktok");
  if ("error" in tiktok) return { ok: false, message: tiktok.error };

  const depositPercent = Number(formData.get("depositPercent") ?? 25);
  if (!Number.isInteger(depositPercent) || depositPercent < 0 || depositPercent > 100) return { ok: false, message: "Deposit must be a whole number from 0 to 100." };
  const walletNumber = String(formData.get("walletNumber") ?? "").replace(/[\s-]/g, "");
  if (walletNumber && !/^01[0125]\d{8}$/.test(walletNumber)) return { ok: false, message: "Wallet number must be an Egyptian mobile number, e.g. 01012345678." };
  const instapayAddress = String(formData.get("instapayAddress") ?? "").trim().replace(/\s+/g, "");
  if (instapayAddress && !/^[\w.+-]{3,40}(@instapay)?$/i.test(instapayAddress)) return { ok: false, message: "InstaPay must be a mobile number or an address like name@instapay." };
  if (depositPercent > 0 && !walletNumber && !instapayAddress) return { ok: false, message: "Add the wallet or InstaPay number that receives deposits, or set the deposit to 0." };

  await updateStoreSettings({
    storeName: String(formData.get("storeName") ?? "").slice(0, 120),
    supportEmail: String(formData.get("supportEmail") ?? "").slice(0, 200),
    currency: String(formData.get("currency") ?? "EGP").slice(0, 10),
    timezone: String(formData.get("timezone") ?? "").slice(0, 60),
    freeShippingThreshold: numbers.freeShippingThreshold!,
    flatShippingRate: numbers.flatShippingRate!,
    taxRate: numbers.taxRate!,
    lowStockThreshold: numbers.lowStockThreshold!,
    orderNotifications: formData.get("orderNotifications") === "on",
    lowStockNotifications: formData.get("lowStockNotifications") === "on",
    metaPixelIds: meta.ids,
    tiktokPixelIds: tiktok.ids,
    depositPercent,
    walletNumber,
    instapayAddress,
  });
  revalidatePath("/checkout");
  revalidatePath("/admin/settings");
  // Pixels are rendered by the storefront layout.
  revalidatePath("/", "layout");
  return { ok: true };
}

export interface ChangePasswordState {
  ok?: boolean;
  error?: string;
}

/** The signed-in admin changes their own dashboard password. */
export async function changeAdminPasswordAction(_prev: ChangePasswordState, formData: FormData): Promise<ChangePasswordState> {
  const admin = await requireAdmin();
  const current = String(formData.get("currentPassword") ?? "");
  const next = String(formData.get("newPassword") ?? "");
  const confirm = String(formData.get("confirmPassword") ?? "");

  if (!current || !next) return { error: "Fill in your current and new password." };
  if (next.length < 8) return { error: "The new password must be at least 8 characters." };
  if (next.length > 72) return { error: "The new password must be 72 characters or fewer." };
  if (next !== confirm) return { error: "The new passwords don't match." };
  if (next === current) return { error: "The new password must be different from the current one." };

  const limitKey = `change-password:${admin.id}`;
  const limit = rateLimit(limitKey, 5, 15 * 60 * 1000);
  if (!limit.ok) return { error: `Too many attempts. Try again in ${limit.retryInMin} min.` };

  if (hasSupabase()) {
    // Check the current password with a throwaway client, so the admin's own session cookie isn't touched.
    const verifier = createClient(supabaseEnv.url(), supabaseEnv.anonKey(), {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error: wrong } = await verifier.auth.signInWithPassword({ email: admin.email, password: current });
    if (wrong) return { error: "Your current password is incorrect." };
    // "local" ends only this check's session — the default ("global") would sign the admin out everywhere.
    await verifier.auth.signOut({ scope: "local" });

    const sb = await supabaseServer();
    const { error } = await sb.auth.updateUser({ password: next });
    if (error) return { error: error.message || "Couldn't change the password. Try again." };
  } else {
    const user = findAdminById(admin.id);
    if (!user || !verifyAdminPassword(user, current)) return { error: "Your current password is incorrect." };
    setAdminPassword(user, next);
  }

  resetRateLimit(limitKey);
  return { ok: true };
}

/**
 * One-click import of the demo catalogue (products, categories, coupons,
 * settings, sample orders are NOT copied) into Supabase. Safe to re-run: rows
 * are upserted by id.
 */
export async function seedSupabaseAction(): Promise<{ ok: boolean; message: string }> {
  await requireAdmin();
  if (!hasSupabase()) return { ok: false, message: "Supabase is not configured." };
  try {
    const [products, categories, coupons, settings] = await Promise.all([
      fileDb.products.list(),
      fileDb.categories.list(),
      fileDb.coupons.list(),
      fileDb.settings.get(),
    ]);
    for (const [i, c] of categories.entries()) await supabaseDb.categories.upsert(c, { sort: i });
    for (const p of products) await supabaseDb.products.upsert(p);
    for (const c of coupons) await supabaseDb.coupons.upsert(c);
    await supabaseDb.settings.save(settings);
    return { ok: true, message: `Imported ${products.length} products, ${categories.length} categories, ${coupons.length} coupons.` };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Import failed." };
  }
}

// ─────────────── Admin users ───────────────

export interface TeamActionState {
  ok?: boolean;
  message?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function addAdminAction(_prev: TeamActionState, formData: FormData): Promise<TeamActionState> {
  const me = await requireAdmin();
  const limited = rateLimit(`add-admin:${me.id}`, 10, 15 * 60 * 1000);
  if (!limited.ok) return { ok: false, message: `Too many attempts. Try again in ${limited.retryInMin} minutes.` };

  const name = String(formData.get("name") ?? "").trim().slice(0, 60);
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!name) return { ok: false, message: "Enter their name." };
  if (!EMAIL_RE.test(email) || email.length > 200) return { ok: false, message: "Enter a valid email address." };
  if (password.length < 8 || password.length > 72) return { ok: false, message: "The password must be 8 to 72 characters." };

  const result = await addTeamMember({ name, email, password });
  if (result.ok) revalidatePath("/admin/settings");
  return result;
}

export async function removeAdminAction(_prev: TeamActionState, formData: FormData): Promise<TeamActionState> {
  const me = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return { ok: false, message: "Missing admin." };
  const result = await removeTeamMember(id, me);
  if (result.ok) revalidatePath("/admin/settings");
  return result;
}
