import { PageHeader } from "@/components/PageHeader";
import { requirePermission } from "@/infra/session/session";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requirePermission("dashboard:view");
  return <PageHeader title="Dashboard" description={`Welcome, ${user.name}.`} />;
}
