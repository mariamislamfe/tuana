import "server-only";
import { redirect } from "next/navigation";
import { getCurrentUser, type AppUser } from "./current-user";

/**
 * Server Actions are public HTTP endpoints — the route proxy only protects
 * page URLs — so every admin action must call this first.
 */
export async function requireAdmin(): Promise<AppUser> {
  const user = await getCurrentUser("admin");
  if (!user) throw new Error("Unauthorized");
  return user;
}

/**
 * For dashboard pages. The route proxy only checks that someone is signed in,
 * and with Supabase a customer account is "signed in" too, so every admin page
 * checks the role itself and sends anyone else to the admin sign-in.
 */
export async function requireAdminPage(): Promise<AppUser> {
  const user = await getCurrentUser("admin");
  if (!user) redirect("/admin/login");
  return user;
}
