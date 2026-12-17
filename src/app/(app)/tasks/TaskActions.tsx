"use client";

import { useActionState } from "react";
import { FormMessage, initialActionState } from "@/components/FormMessage";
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
    <div className="min-w-56 space-y-2">
      <div>
        <label htmlFor={noteId} className="sr-only">
          Note for {label}
        </label>
        <input
          id={noteId}
          name="note"
          form={`fail-${taskId}`}
          placeholder="Note (required to fail)"
          className="input py-1 text-xs"
        />
      </div>
      <div className="flex flex-wrap gap-1.5">
        <form action={doneAction}>
          <input type="hidden" name="taskId" value={taskId} />
          <SubmitButton
            className="btn btn-sm bg-green-700 text-white hover:bg-green-800"
            pendingText="…"
            aria-label={`Mark done: ${label}`}
          >
            Done
          </SubmitButton>
        </form>
        <form action={failAction} id={`fail-${taskId}`}>
          <input type="hidden" name="taskId" value={taskId} />
          <SubmitButton
            className="btn btn-sm bg-red-700 text-white hover:bg-red-800"
            pendingText="…"
            aria-label={`Mark failed: ${label}`}
          >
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
