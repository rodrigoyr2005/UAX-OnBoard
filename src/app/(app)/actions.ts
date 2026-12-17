"use server";

import { redirect } from "next/navigation";
import { recordLogout } from "@/domain/auth/login-service";
import { authDeps } from "@/infra/container";
import { getSession } from "@/infra/session/session";

export async function logoutAction(): Promise<void> {
  const session = await getSession();
  if (session.userId) await recordLogout(authDeps(), session.userId);
  session.destroy();
  redirect("/login");
}
