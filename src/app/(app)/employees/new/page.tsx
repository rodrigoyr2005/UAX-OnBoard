import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { listTemplates } from "@/infra/db/queries";
import { requirePermission } from "@/infra/session/session";
import { formatDate } from "@/lib/dates";
import { EmployeeForm } from "./EmployeeForm";

export const metadata = { title: "Register employee" };

/** FR-04: HR registers a joiner. */
export default async function NewEmployeePage() {
  await requirePermission("employees:create");
  const templates = await listTemplates();
  return (
    <>
      <PageHeader
        title="Register employee"
        icon="userPlus"
        description="One grant task is generated for every system in the chosen role template, due on the start date."
        actions={
          <Link href="/employees" className="btn-secondary">
            Back to employees
          </Link>
        }
      />
      <EmployeeForm
        defaultStartDate={formatDate(new Date())}
        templates={templates.map((t) => ({
          id: t.id,
          name: t.name,
          systems: t.systems.filter((s) => s.active).map((s) => s.name),
        }))}
      />
    </>
  );
}
