import { authorize } from "@/infra/session/session";

export async function GET(): Promise<Response> {
  try {
    await authorize("audit:view");
  } catch {
    return new Response("Forbidden", { status: 403 });
  }
  return new Response("timestamp,actor,action,entityType,entityId,details\r\n", {
    headers: { "content-type": "text/csv" },
  });
}
