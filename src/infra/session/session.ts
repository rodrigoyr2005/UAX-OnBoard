import "server-only";
import { getIronSession } from "iron-session";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { can, type Permission } from "@/domain/rbac/permissions";
import type { Role } from "@/domain/types";
import { ForbiddenError } from "@/lib/errors";
import { prisma } from "../db/client";
import { sessionOptions, type SessionData } from "./config";

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export async function getSession() {
  return getIronSession<SessionData>(await cookies(), sessionOptions());
}

/** Loads the logged-in user from the database on every request, so deactivated users lose access at once. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const session = await getSession();
  if (!session.userId) return null;
  const user = await prisma.user.findUnique({ where: { id: session.userId } });
  if (!user || !user.active) return null;
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

/** Pages: redirects to /login when not authenticated. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** Pages: server-side RBAC check (NFR-01). Users without the permission see /forbidden. */
export async function requirePermission(permission: Permission): Promise<CurrentUser> {
  const user = await requireUser();
  if (!can(user.role, permission)) redirect("/forbidden");
  return user;
}

/** Server actions and route handlers: throws instead of redirecting. */
export async function authorize(permission: Permission): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user || !can(user.role, permission)) throw new ForbiddenError();
  return user;
}
