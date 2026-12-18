import { ActionForm } from "@/components/ActionForm";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { SubmitButton } from "@/components/SubmitButton";
import { listSystems, listTemplates } from "@/infra/db/queries";
import { requirePermission } from "@/infra/session/session";
import { createTemplateAction, updateTemplateAction } from "./actions";

export const metadata = { title: "Role templates" };

type SystemOption = { id: string; name: string; active: boolean };

function TemplateFields({
  idPrefix,
  systems,
  name = "",
  description = "",
  selected = [],
}: {
  idPrefix: string;
  systems: SystemOption[];
  name?: string;
  description?: string;
  selected?: string[];
}) {
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={`${idPrefix}-name`} className="label">
            Name
          </label>
          <input id={`${idPrefix}-name`} name="name" defaultValue={name} required className="input" />
        </div>
        <div>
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
      </div>
      <fieldset className="mt-3">
        <legend className="label">Systems this job role needs</legend>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {systems.map((system) => (
            <label key={system.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="systemIds"
                value={system.id}
                defaultChecked={selected.includes(system.id)}
                className="h-4 w-4 accent-accent-700"
              />
              {system.name}
              {!system.active ? <span className="text-xs text-slate-600">(inactive)</span> : null}
            </label>
          ))}
        </div>
      </fieldset>
    </>
  );
}

/** FR-03: role templates (SECURITY_ADMIN only). */
export default async function TemplatesPage() {
  await requirePermission("templates:manage");
  const [templates, systems] = await Promise.all([listTemplates(), listSystems()]);

  return (
    <>
      <PageHeader
        title="Role templates"
        icon="templates"
        description="A template lists the systems a job role needs. Onboarding an employee generates one grant task per system."
      />

      <section className="card mb-6" aria-labelledby="new-template">
        <h2 id="new-template" className="mb-3 text-lg font-semibold text-navy-900">
          Create a role template
        </h2>
        <ActionForm action={createTemplateAction} ariaLabel="Create a role template">
          <TemplateFields idPrefix="new-template" systems={systems} />
          <div className="mt-4">
            <SubmitButton>Create template</SubmitButton>
          </div>
        </ActionForm>
      </section>

      <section aria-labelledby="templates-list">
        <h2 id="templates-list" className="mb-3 text-lg font-semibold text-navy-900">
          Templates ({templates.length})
        </h2>
        <div className="grid gap-4 lg:grid-cols-2">
          {templates.map((template) => (
            <article key={template.id} className="card" data-testid={`template-${template.name}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-navy-900">{template.name}</h3>
                  <p className="text-sm text-slate-700">{template.description}</p>
                </div>
                <p className="text-xs text-slate-600">{template._count.employees} employees</p>
              </div>
              <ul className="mt-3 flex flex-wrap gap-2" aria-label={`Systems in ${template.name}`}>
                {template.systems.map((system) => (
                  <li key={system.id}>
                    <StatusBadge status={system.type} label={system.name} />
                  </li>
                ))}
              </ul>
              <details className="mt-3">
                <summary className="link cursor-pointer text-sm">Edit {template.name}</summary>
                <ActionForm
                  action={updateTemplateAction}
                  className="mt-3"
                  ariaLabel={`Edit ${template.name}`}
                >
                  <input type="hidden" name="id" value={template.id} />
                  <TemplateFields
                    idPrefix={`edit-${template.id}`}
                    systems={systems}
                    name={template.name}
                    description={template.description}
                    selected={template.systems.map((s) => s.id)}
                  />
                  <div className="mt-3">
                    <SubmitButton className="btn-primary btn-sm">Save changes</SubmitButton>
                  </div>
                </ActionForm>
              </details>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
