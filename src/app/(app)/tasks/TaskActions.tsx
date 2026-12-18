"use client";

import { useActionState } from "react";
import { FormMessage, initialActionState } from "@/components/FormMessage";
import { Icon } from "@/components/Icon";
import { SubmitButton } from "@/components/SubmitButton";
import { completeTaskAction, failTaskAction, retryTaskAction } from "./actions";

/** Row actions of the IT queue (FR-05, FR-07). Labels include the task so they are unique for screen readers. */
export function TaskActions({
  taskId,
  label,
  canRetry,
}: {
  taskId: string;
  label: string;
  canRetry: boolean;
}) {
  const [doneState, doneAction] = useActionState(completeTaskAction, initialActionState);
  const [failState, failAction] = useActionState(failTaskAction, initialActionState);
  const [retryState, retryAction] = useActionState(retryTaskAction, initialActionState);
  const noteId = `note-${taskId}`;

  return (
    <div className="w-52 space-y-2">
      <div>
        <label htmlFor={noteId} className="sr-only">
          Note for {label}
        </label>
        <input
          id={noteId}
          name="note"
          form={`fail-${taskId}`}
          placeholder="Note (required to fail)"
          className="input rounded-md py-1.5 text-xs"
        />
      </div>
      <div className="flex flex-wrap gap-1.5">
        <form action={doneAction}>
          <input type="hidden" name="taskId" value={taskId} />
          <SubmitButton className="btn-success btn-sm" pendingText="…" aria-label={`Mark done: ${label}`}>
            <Icon name="check" className="h-3.5 w-3.5" />
            Done
          </SubmitButton>
        </form>
        <form action={failAction} id={`fail-${taskId}`}>
          <input type="hidden" name="taskId" value={taskId} />
          <SubmitButton className="btn-danger btn-sm" pendingText="…" aria-label={`Mark failed: ${label}`}>
            <Icon name="failed" className="h-3.5 w-3.5" />
            Failed
          </SubmitButton>
        </form>
        {canRetry ? (
          <form action={retryAction}>
            <input type="hidden" name="taskId" value={taskId} />
            <SubmitButton
              className="btn-secondary btn-sm"
              pendingText="Retrying…"
              aria-label={`Retry automation: ${label}`}
            >
              <Icon name="refresh" className="h-3.5 w-3.5" />
              Retry
            </SubmitButton>
          </form>
        ) : null}
      </div>
      {[doneState, failState, retryState].map((state, index) => (
        <FormMessage key={index} state={state} />
      ))}
    </div>
  );
}
