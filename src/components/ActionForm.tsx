"use client";

import { useActionState } from "react";
import { FormMessage, initialActionState, type ActionState } from "./FormMessage";

type ServerAction = (prev: ActionState, formData: FormData) => Promise<ActionState>;

/** A form bound to a server action that shows the action's success or error message. */
export function ActionForm({
  action,
  children,
  className,
  ariaLabel,
}: {
  action: ServerAction;
  children: React.ReactNode;
  className?: string;
  ariaLabel?: string;
}) {
  const [state, formAction] = useActionState(action, initialActionState);
  return (
    <form action={formAction} className={className} aria-label={ariaLabel}>
      {children}
      <div className="basis-full">
        <FormMessage state={state} />
      </div>
    </form>
  );
}
