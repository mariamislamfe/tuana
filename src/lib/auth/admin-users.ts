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
// With Supabase connected, admins sign in with Supabase Auth instead (see admin-team.ts).
const seedHash = bcrypt.hashSync("tuana-admin-2026", 10);

const seedAdmins: AdminUser[] = [
  { id: "admin-1", name: "Jordan Ellis", email: "admin@tuana.com", passwordHash: seedHash, role: "owner" },
];

/** Admins added from the dashboard (demo mode), in data/admin-users.json. */
const addedAdmins = persistedStore<AdminUser[]>("admin-users", 1, () => []);
/** Seed admins removed from the dashboard (demo mode): their ids. */
const removedSeedAdmins = persistedStore<string[]>("admin-users-removed", 1, () => []);

/** Passwords changed from the dashboard (demo mode): user id → bcrypt hash, in data/admin-passwords.json. */
const changedPasswords = persistedStore<Record<string, string>>("admin-passwords", 1, () => ({}));

export function listDemoAdmins(): AdminUser[] {
  const removed = new Set(removedSeedAdmins.get());
  return [...seedAdmins.filter((u) => !removed.has(u.id)), ...addedAdmins.get()];
}

export function findAdminByEmail(email: string) {
  return listDemoAdmins().find((u) => u.email.toLowerCase() === email.toLowerCase());
}

export function findAdminById(id: string) {
  return listDemoAdmins().find((u) => u.id === id);
}

export function verifyAdminPassword(user: AdminUser, password: string) {
  const hash = changedPasswords.get()[user.id] ?? user.passwordHash;
  return bcrypt.compareSync(password, hash);
}

export function setAdminPassword(user: AdminUser, password: string) {
  changedPasswords.get()[user.id] = bcrypt.hashSync(password, 10);
  changedPasswords.save();
}

export function addDemoAdmin(input: { name: string; email: string; password: string }): AdminUser {
  const user: AdminUser = {
    id: `admin-${Date.now().toString(36)}`,
    name: input.name,
    email: input.email,
    passwordHash: bcrypt.hashSync(input.password, 10),
    role: "manager",
  };
  addedAdmins.get().push(user);
  addedAdmins.save();
  return user;
}

export function removeDemoAdmin(id: string) {
  const list = addedAdmins.get();
  const i = list.findIndex((u) => u.id === id);
  if (i >= 0) {
    list.splice(i, 1);
    addedAdmins.save();
  } else if (seedAdmins.some((u) => u.id === id)) {
    removedSeedAdmins.get().push(id);
    removedSeedAdmins.save();
  }
}
