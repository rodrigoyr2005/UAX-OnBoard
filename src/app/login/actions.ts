"use server";

import { redirect } from "next/navigation";
import type { ActionState } from "@/components/FormMessage";
import { authenticate } from "@/domain/auth/login-service";
import { authDeps } from "@/infra/container";
import { getSession } from "@/infra/session/session";
import { firstIssue, loginSchema } from "@/lib/validation";

/** FR-01: email + password login. Creates the session cookie on success. */
export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { ok: false, message: firstIssue(parsed.error) };

  const result = await authenticate(authDeps(), parsed.data.email, parsed.data.password);
  if (!result.ok) return { ok: false, message: result.error };

  const session = await getSession();
  session.userId = result.user.id;
  await session.save();
  redirect("/dashboard");
}
