import { ActionForm } from "@/components/ActionForm";
import { PageHeader } from "@/components/PageHeader";
import { SubmitButton } from "@/components/SubmitButton";
import { orphanThreshold } from "@/infra/db/queries";
import { readGitHubConfig, usesRealGitHub } from "@/infra/github";
import { requirePermission } from "@/infra/session/session";
import { updateSettingsAction } from "./actions";

export const metadata = { title: "Settings" };

/** FR-08 settings + read-only view of the GitHub integration (FR-07). The token is never shown. */
export default async function SettingsPage() {
  await requirePermission("settings:manage");
  const threshold = await orphanThreshold();
  const github = readGitHubConfig();
  const realMode = usesRealGitHub(github);

  return (
    <>
      <PageHeader title="Settings" icon="settings" description="Configuration of alerts and integrations." />
      <section className="card mb-6 max-w-2xl" aria-labelledby="orphan-settings">
        <h2 id="orphan-settings" className="mb-1 text-lg font-semibold text-navy-900">
          Orphaned access alerts
        </h2>
        <p className="mb-4 text-sm text-slate-700">
          A revoke task that is still pending or failed more than N days after the employee&apos;s end date is
          flagged as orphaned access on the dashboard.
        </p>
        <ActionForm
          action={updateSettingsAction}
          className="flex flex-wrap items-end gap-3"
          ariaLabel="Orphaned access settings"
        >
          <div>
            <label htmlFor="orphanThresholdDays" className="label">
              Threshold N (days)
            </label>
            <input
              id="orphanThresholdDays"
              name="orphanThresholdDays"
              type="number"
              min={0}
              max={365}
              required
              defaultValue={threshold}
              className="input w-32"
            />
          </div>
          <SubmitButton>Save settings</SubmitButton>
        </ActionForm>
      </section>

      <section className="card max-w-2xl" aria-labelledby="github-settings">
        <h2 id="github-settings" className="mb-1 text-lg font-semibold text-navy-900">
          GitHub integration
        </h2>
        <p className="mb-4 text-sm text-slate-700">
          Configured with environment variables (see README). Values are read-only here.
        </p>
        <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 text-sm">
          <dt className="font-medium">Mode</dt>
          <dd data-testid="github-mode">{realMode ? "Real (GitHub REST API)" : "Mock (no API calls)"}</dd>
          <dt className="font-medium">Repository</dt>
          <dd>{github.owner && github.repo ? `${github.owner}/${github.repo}` : "Not configured"}</dd>
          <dt className="font-medium">Token</dt>
          <dd>{github.token ? "Configured (hidden)" : "Not configured"}</dd>
          <dt className="font-medium">Permission requested</dt>
          <dd>
            Read (pull) access as collaborator. GitHub applies it on organisation repositories; collaborators
            of a personal repository always get write access.
          </dd>
        </dl>
      </section>
    </>
  );
}
