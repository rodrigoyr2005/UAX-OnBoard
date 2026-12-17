"use client";

import { useActionState } from "react";
import { FormMessage, initialActionState } from "@/components/FormMessage";
import { SubmitButton } from "@/components/SubmitButton";
import { updateGithubUsernameAction } from "../actions";

/** FR-07: lets HR correct the GitHub username so a failed automated task can succeed. */
export function GithubUsernameForm({ employeeId, current }: { employeeId: string; current: string }) {
  const [state, formAction] = useActionState(updateGithubUsernameAction, initialActionState);
  return (
    <form action={formAction} className="mt-2 space-y-2" aria-label="Change GitHub username">
      <input type="hidden" name="employeeId" value={employeeId} />
      <label htmlFor="githubUsernameEdit" className="sr-only">
        GitHub username
      </label>
      <div className="flex flex-wrap gap-2">
        <input
          id="githubUsernameEdit"
          name="githubUsername"
          defaultValue={current}
          autoComplete="off"
          placeholder="GitHub username"
          className="input w-44 py-1 text-sm"
        />
        <SubmitButton className="btn-secondary btn-sm" pendingText="Saving…">
          Save
        </SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}
