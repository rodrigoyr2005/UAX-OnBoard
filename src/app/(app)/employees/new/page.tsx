import { PageHeader } from "@/components/PageHeader";
import { requirePermission } from "@/infra/session/session";

export default async function Page() {
  await requirePermission("employees:create");
  return <PageHeader title="Register employee" description="Implemented in the next milestone." />;
}
