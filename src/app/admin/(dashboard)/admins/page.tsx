import type { Metadata } from "next";
import { Trash2 } from "lucide-react";
import { googleEnabled } from "@/auth";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/db";
import { deleteAdmin, saveAdmin } from "../../actions";
import { ActionForm, SubmitButton } from "../../_components/action-form";
import { Card, PageHeader, formatDate } from "../../_components/ui";

export const metadata: Metadata = { title: "Admins" };

export default async function AdminsPage() {
  const me = await requireAdmin();
  const admins = await prisma.adminUser.findMany({ orderBy: { createdAt: "asc" } });

  return (
    <>
      <PageHeader
        title="Admins"
        description={
          googleEnabled
            ? "People who can sign in to this dashboard, with a password or with Google using the same email."
            : "People who can sign in to this dashboard. Google sign-in will also work for these emails once it's configured."
        }
      />

      <Card className="mb-6">
        <h2 className="font-bold">Add an admin</h2>
        <ActionForm action={saveAdmin} resetOnSuccess className="mt-4 flex flex-wrap items-end gap-3">
          <div className="min-w-56 flex-1">
            <label className="label" htmlFor="new-email">Email</label>
            <input id="new-email" name="email" type="email" required className="input" />
          </div>
          <div className="min-w-40 flex-1">
            <label className="label" htmlFor="new-name">Name</label>
            <input id="new-name" name="name" className="input" />
          </div>
          <div className="min-w-48 flex-1">
            <label className="label" htmlFor="new-password">
              Password <span className="font-normal text-neutral-400">{googleEnabled ? "optional with Google" : "min. 8 characters"}</span>
            </label>
            <input id="new-password" name="password" type="password" autoComplete="new-password" required={!googleEnabled} className="input" />
          </div>
          <SubmitButton pendingText="Adding…">Add admin</SubmitButton>
        </ActionForm>
      </Card>

      <Card className="!p-0">
        <ul className="divide-y divide-neutral-100">
          {admins.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-3 px-4 py-4 md:px-6">
              <div className="w-full min-w-0 md:w-64">
                <p className="truncate font-semibold">
                  {a.email} {a.id === me.id && <span className="text-xs font-normal text-brand-600">(you)</span>}
                </p>
                <p className="text-xs text-neutral-500">
                  {a.passwordHash ? (a.mustChangePassword ? "Temporary password" : "Password") : "Google only"} · {a.lastLoginAt ? `Last sign-in ${formatDate(a.lastLoginAt)}` : "Never signed in"}
                </p>
              </div>
              <ActionForm action={saveAdmin} className="flex flex-1 flex-wrap items-center gap-3">
                <input type="hidden" name="id" value={a.id} />
                <input name="name" defaultValue={a.name ?? ""} placeholder="Name" aria-label="Name" className="input min-w-32 flex-1" />
                <input
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="New password"
                  aria-label="New password"
                  className="input min-w-36 flex-1"
                />
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="active" defaultChecked={a.active} disabled={a.id === me.id} className="size-4 accent-brand-600" />
                  Active
                  {a.id === me.id && <input type="hidden" name="active" value="on" />}
                </label>
                <SubmitButton className="btn-outline" pendingText="…">Save</SubmitButton>
              </ActionForm>
              {a.id !== me.id && (
                <ActionForm action={deleteAdmin} confirm={`Remove ${a.email}? They won't be able to sign in.`}>
                  <input type="hidden" name="id" value={a.id} />
                  <SubmitButton
                    className="grid size-10 place-items-center rounded-md text-neutral-400 hover:bg-red-50 hover:text-red-600"
                    aria-label={`Remove ${a.email}`}
                  >
                    <Trash2 className="size-4" />
                  </SubmitButton>
                </ActionForm>
              )}
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
