import { PageHeader } from "@/components/PageHeader";
import { requirePermission } from "@/infra/session/session";

export default async function Page() {
  await requirePermission("tasks:view");
  return <PageHeader title="Task queue" description="Implemented in the next milestone." />;
}
