import "server-only";
import { hasSupabase } from "@/lib/db/env";
import { serviceClient } from "@/lib/db/supabase-backend";
import { addDemoAdmin, findAdminByEmail, listDemoAdmins, removeDemoAdmin } from "./admin-users";

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  /** Listed in the ADMIN_EMAILS env var: promoted again on every sign-in, so it can't be removed here. */
  fromEnv: boolean;
}

export type TeamResult = { ok: true; message: string } | { ok: false; message: string };

function envAdminEmails() {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/** Everyone who can open the dashboard. */
export async function listTeam(): Promise<TeamMember[]> {
  const env = envAdminEmails();
  if (!hasSupabase()) {
    return listDemoAdmins().map((u) => ({ id: u.id, name: u.name, email: u.email, fromEnv: false }));
  }
  const { data, error } = await serviceClient()
    .from("profiles")
    .select("id, email, full_name, created_at")
    .eq("role", "admin")
    .order("created_at", { ascending: true });
  if (error) throw new Error(`Could not load admins: ${error.message}`);
  return (data ?? []).map((p) => {
    const email = String(p.email ?? "");
    return { id: p.id, name: p.full_name || email.split("@")[0] || "Admin", email, fromEnv: env.includes(email.toLowerCase()) };
  });
}

/**
 * Gives someone dashboard access. A new email gets an account with the given
 * password (already confirmed, so they can sign in straight away). An email
 * that already has an account keeps its own password and is just promoted.
 */
export async function addTeamMember(input: { name: string; email: string; password: string }): Promise<TeamResult> {
  const email = input.email.toLowerCase();

  if (!hasSupabase()) {
    if (findAdminByEmail(email)) return { ok: false, message: "This email is already an admin." };
    addDemoAdmin({ ...input, email });
    return { ok: true, message: `${email} can now sign in to the dashboard.` };
  }

  const sb = serviceClient();
  const { data: existing } = await sb.from("profiles").select("id, role, full_name").eq("email", email).maybeSingle();

  if (existing) {
    if (existing.role === "admin") return { ok: false, message: "This email is already an admin." };
    const { error } = await sb
      .from("profiles")
      .update({ role: "admin", full_name: existing.full_name || input.name })
      .eq("id", existing.id);
    if (error) return { ok: false, message: `Could not add admin: ${error.message}` };
    return { ok: true, message: `${email} already had an account. They're now an admin and sign in with their own password.` };
  }

  const { data: created, error } = await sb.auth.admin.createUser({
    email,
    password: input.password,
    email_confirm: true,
    user_metadata: { full_name: input.name },
  });
  if (error || !created.user) {
    const taken = /already|registered|exists/i.test(error?.message ?? "");
    return { ok: false, message: taken ? "This email already has an account. Ask them to sign in once, then add them again." : `Could not create the account: ${error?.message ?? "unknown error"}` };
  }

  const { error: roleError } = await sb
    .from("profiles")
    .upsert({ id: created.user.id, email, full_name: input.name, role: "admin" }, { onConflict: "id" });
  if (roleError) return { ok: false, message: `Account created but could not make it an admin: ${roleError.message}` };
  return { ok: true, message: `${email} can now sign in to the dashboard with the password you set.` };
}

/** Takes dashboard access away. The account itself stays (they keep any customer orders). */
export async function removeTeamMember(id: string, me: { id: string }): Promise<TeamResult> {
  if (id === me.id) return { ok: false, message: "You can't remove yourself." };
  const team = await listTeam();
  const member = team.find((m) => m.id === id);
  if (!member) return { ok: false, message: "That admin no longer exists." };
  if (team.length <= 1) return { ok: false, message: "The dashboard needs at least one admin." };
  if (member.fromEnv) {
    return { ok: false, message: `${member.email} is listed in the ADMIN_EMAILS setting on the server. Remove it there first.` };
  }

  if (!hasSupabase()) {
    removeDemoAdmin(id);
  } else {
    const { error } = await serviceClient().from("profiles").update({ role: "customer" }).eq("id", id);
    if (error) return { ok: false, message: `Could not remove admin: ${error.message}` };
  }
  return { ok: true, message: `${member.email} can no longer open the dashboard.` };
}
