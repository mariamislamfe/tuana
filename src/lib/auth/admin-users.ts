import "server-only";
import bcrypt from "bcryptjs";
import { persistedStore } from "@/lib/server/persist";

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: "owner" | "manager" | "support";
}

// Demo mode only (no Supabase): email admin@tuana.com / password tuana-admin-2026.
// With Supabase connected, admins sign in with Supabase Auth instead.
const seedHash = bcrypt.hashSync("tuana-admin-2026", 10);

export const adminUsers: AdminUser[] = [
  { id: "admin-1", name: "Jordan Ellis", email: "admin@tuana.com", passwordHash: seedHash, role: "owner" },
];

/** Passwords changed from the dashboard (demo mode): user id → bcrypt hash, in data/admin-passwords.json. */
const changedPasswords = persistedStore<Record<string, string>>("admin-passwords", 1, () => ({}));

export function findAdminByEmail(email: string) {
  return adminUsers.find((u) => u.email.toLowerCase() === email.toLowerCase());
}

export function findAdminById(id: string) {
  return adminUsers.find((u) => u.id === id);
}

export function verifyAdminPassword(user: AdminUser, password: string) {
  const hash = changedPasswords.get()[user.id] ?? user.passwordHash;
  return bcrypt.compareSync(password, hash);
}

export function setAdminPassword(user: AdminUser, password: string) {
  changedPasswords.get()[user.id] = bcrypt.hashSync(password, 10);
  changedPasswords.save();
}
