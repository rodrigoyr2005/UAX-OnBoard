"use client";

import { useActionState } from "react";
import { FormMessage, initialActionState } from "@/components/FormMessage";
import { SubmitButton } from "@/components/SubmitButton";
import { createEmployeeAction } from "../actions";

export interface TemplateOption {
  id: string;
  name: string;
  systems: string[];
}

export function EmployeeForm({
  templates,
  defaultStartDate,
}: {
  templates: TemplateOption[];
  defaultStartDate: string;
}) {
  const [state, formAction] = useActionState(createEmployeeAction, initialActionState);
  return (
    <form action={formAction} className="card space-y-4" aria-label="Register employee">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="fullName" className="label">
            Full name
          </label>
          <input id="fullName" name="fullName" required autoComplete="off" className="input" />
        </div>
        <div>
          <label htmlFor="email" className="label">
            Work email
          </label>
          <input id="email" name="email" type="email" required autoComplete="off" className="input" />
        </div>
        <div>
          <label htmlFor="department" className="label">
            Department
          </label>
          <input id="department" name="department" required className="input" />
        </div>
        <div>
          <label htmlFor="roleTemplateId" className="label">
            Role template
          </label>
          <select id="roleTemplateId" name="roleTemplateId" required defaultValue="" className="input">
            <option value="" disabled>
              Choose a role template
            </option>
            {templates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.systems.join(", ")})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="startDate" className="label">
            Start date
          </label>
          <input
            id="startDate"
            name="startDate"
            type="date"
            required
            defaultValue={defaultStartDate}
            className="input"
          />
        </div>
        <div>
          <label htmlFor="githubUsername" className="label">
            GitHub username <span className="font-normal text-slate-600">(optional)</span>
          </label>
          <input
            id="githubUsername"
            name="githubUsername"
            autoComplete="off"
            aria-describedby="githubUsername-help"
            className="input"
          />
          <p id="githubUsername-help" className="mt-1 text-xs text-slate-600">
            Needed for automated GitHub access (Developer template).
          </p>
        </div>
      </div>
      <FormMessage state={state} />
      <SubmitButton pendingText="Registering…">Register and generate tasks</SubmitButton>
    </form>
  );
}
