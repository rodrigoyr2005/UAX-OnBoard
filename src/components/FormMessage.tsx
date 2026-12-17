export interface ActionState {
  ok: boolean;
  message?: string;
}

export const initialActionState: ActionState = { ok: true };

/** Announces form results to screen readers (role=alert for errors, status for success). */
export function FormMessage({ state }: { state: ActionState }) {
  if (!state.message) return null;
  return state.ok ? (
    <p
      role="status"
      className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-900 ring-1 ring-green-700/30"
    >
      {state.message}
    </p>
  ) : (
    <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-900 ring-1 ring-red-700/30">
      {state.message}
    </p>
  );
}
