import { PageHeader } from "@/components/PageHeader";
import { requirePermission } from "@/infra/session/session";

export default async function Page() {
  await requirePermission("employees:view");
  return <PageHeader title="Employees" description="Implemented in the next milestone." />;
}
