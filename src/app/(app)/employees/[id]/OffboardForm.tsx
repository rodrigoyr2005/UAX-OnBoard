"use client";

import { useActionState } from "react";
import { FormMessage, initialActionState } from "@/components/FormMessage";
import { SubmitButton } from "@/components/SubmitButton";
import { offboardEmployeeAction } from "../actions";

export function OffboardForm({ employeeId, defaultEndDate }: { employeeId: string; defaultEndDate: string }) {
  const [state, formAction] = useActionState(offboardEmployeeAction, initialActionState);
  return (
    <form action={formAction} className="space-y-3" aria-label="Start offboarding">
      <input type="hidden" name="employeeId" value={employeeId} />
      <div>
        <label htmlFor="endDate" className="label">
          Last working day (end date)
        </label>
        <input
          id="endDate"
          name="endDate"
          type="date"
          required
          defaultValue={defaultEndDate}
          className="input max-w-xs"
        />
      </div>
      <p className="text-xs text-slate-700">
        A revoke task is generated for every system that was granted. Grant tasks that were never completed
        are cancelled.
      </p>
      <FormMessage state={state} />
      <SubmitButton className="btn-danger" pendingText="Starting offboarding…">
        Start offboarding
      </SubmitButton>
    </form>
  );
}
