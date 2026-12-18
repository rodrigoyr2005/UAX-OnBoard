"use client";

import { useActionState, useRef } from "react";
import { FormMessage, initialActionState } from "@/components/FormMessage";
import { Icon } from "@/components/Icon";
import { SubmitButton } from "@/components/SubmitButton";
import { loginAction } from "./actions";

/** Seeded demo accounts (documented in the README). The buttons only fill in the form. */
const DEMO_ACCOUNTS = [
  { role: "HR", email: "hr@onboard.local", hint: "Joiners and leavers" },
  { role: "IT", email: "it@onboard.local", hint: "Task queue" },
  { role: "Admin", email: "admin@onboard.local", hint: "Everything + audit" },
];
const DEMO_PASSWORD = "Demo1234!";

export function LoginForm() {
  const [state, formAction] = useActionState(loginAction, initialActionState);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const fillAccount = (email: string) => {
    if (emailRef.current) emailRef.current.value = email;
    if (passwordRef.current) passwordRef.current.value = DEMO_PASSWORD;
    passwordRef.current?.focus();
  };

  return (
    <>
      <form action={formAction} className="space-y-4" noValidate>
        <div>
          <label htmlFor="email" className="label">
            Email
          </label>
          <input
            ref={emailRef}
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            required
            placeholder="name@company.com"
            className="input py-2.5"
          />
        </div>
        <div>
          <label htmlFor="password" className="label">
            Password
          </label>
          <input
            ref={passwordRef}
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className="input py-2.5"
          />
        </div>
        <FormMessage state={state} />
        <SubmitButton className="btn-primary w-full py-2.5" pendingText="Signing in…">
          <Icon name="lock" className="h-4 w-4" />
          Sign in
        </SubmitButton>
      </form>

      <div className="mt-6 border-t border-slate-200 pt-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
          Demo accounts · password{" "}
          <span className="font-mono normal-case tracking-normal">{DEMO_PASSWORD}</span>
        </p>
        <ul className="mt-3 grid grid-cols-3 gap-2">
          {DEMO_ACCOUNTS.map((account) => (
            <li key={account.email}>
              <button
                type="button"
                onClick={() => fillAccount(account.email)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2 py-2.5 text-center transition-colors hover:border-accent-600 hover:bg-accent-50"
              >
                <span className="block text-sm font-semibold text-navy-900">{account.role}</span>
                <span className="block text-[11px] text-slate-600">{account.hint}</span>
                <span className="sr-only"> — fill in the demo account {account.email}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
