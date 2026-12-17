import { PageHeader } from "@/components/PageHeader";
import { requirePermission } from "@/infra/session/session";

export default async function Page() {
  await requirePermission("settings:manage");
  return <PageHeader title="Settings" description="Implemented in the next milestone." />;
}
