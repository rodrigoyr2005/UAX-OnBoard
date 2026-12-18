import { ActionForm } from "@/components/ActionForm";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { SubmitButton } from "@/components/SubmitButton";
import { listSystems } from "@/infra/db/queries";
import { requirePermission } from "@/infra/session/session";
import { createSystemAction, toggleSystemAction, updateSystemAction } from "./actions";

export const metadata = { title: "Systems" };

function SystemFields({
  idPrefix,
  name = "",
  description = "",
  type = "MANUAL",
}: {
  idPrefix: string;
  name?: string;
  description?: string;
  type?: string;
}) {
  return (
    <>
      <div className="min-w-40 flex-1">
        <label htmlFor={`${idPrefix}-name`} className="label">
          Name
        </label>
        <input id={`${idPrefix}-name`} name="name" defaultValue={name} required className="input" />
      </div>
      <div className="min-w-56 flex-[2]">
        <label htmlFor={`${idPrefix}-description`} className="label">
          Description
        </label>
        <input
          id={`${idPrefix}-description`}
          name="description"
          defaultValue={description}
          className="input"
        />
      </div>
      <div className="min-w-44">
        <label htmlFor={`${idPrefix}-type`} className="label">
          Type
        </label>
        <select id={`${idPrefix}-type`} name="type" defaultValue={type} className="input">
          <option value="MANUAL">Manual</option>
          <option value="AUTOMATED_GITHUB">Automated (GitHub)</option>
        </select>
      </div>
    </>
  );
}

/** FR-02: systems catalog (SECURITY_ADMIN only). */
export default async function SystemsPage() {
  await requirePermission("systems:manage");
  const systems = await listSystems();

  return (
    <>
      <PageHeader
        title="Systems"
        icon="systems"
        description="Applications and services employees need access to. Manual systems become tasks for IT; GitHub systems are automated."
      />

      <section className="card mb-6" aria-labelledby="new-system">
        <h2 id="new-system" className="mb-3 text-lg font-semibold text-navy-900">
          Add a system
        </h2>
        <ActionForm
          action={createSystemAction}
          className="flex flex-wrap items-end gap-3"
          ariaLabel="Add a system"
        >
          <SystemFields idPrefix="new-system" />
          <SubmitButton>Add system</SubmitButton>
        </ActionForm>
      </section>

      <section className="card overflow-x-auto" aria-labelledby="systems-list">
        <h2 id="systems-list" className="mb-3 text-lg font-semibold text-navy-900">
          Catalog ({systems.length})
        </h2>
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Type</th>
              <th scope="col">Status</th>
              <th scope="col">Description</th>
              <th scope="col">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {systems.map((system) => (
              <tr key={system.id}>
                <td className="font-medium">{system.name}</td>
                <td>
                  <StatusBadge status={system.type} />
                </td>
                <td>
                  <StatusBadge status={system.active ? "ACTIVE" : "INACTIVE"} />
                </td>
                <td className="text-slate-700">{system.description}</td>
                <td className="w-1/3">
                  <details>
                    <summary className="link cursor-pointer text-sm">Edit {system.name}</summary>
                    <ActionForm
                      action={updateSystemAction}
                      className="mt-2 flex flex-wrap items-end gap-2"
                      ariaLabel={`Edit ${system.name}`}
                    >
                      <input type="hidden" name="id" value={system.id} />
                      <SystemFields
                        idPrefix={`edit-${system.id}`}
                        name={system.name}
                        description={system.description}
                        type={system.type}
                      />
                      <SubmitButton className="btn-primary btn-sm">Save</SubmitButton>
                    </ActionForm>
                  </details>
                  <ActionForm action={toggleSystemAction} className="mt-2">
                    <input type="hidden" name="id" value={system.id} />
                    <input type="hidden" name="active" value={system.active ? "false" : "true"} />
                    <SubmitButton className="btn-secondary btn-sm" pendingText="Updating…">
                      {system.active ? `Deactivate ${system.name}` : `Reactivate ${system.name}`}
                    </SubmitButton>
                  </ActionForm>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
