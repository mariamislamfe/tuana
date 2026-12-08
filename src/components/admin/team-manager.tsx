"use client";

import { useActionState, useEffect, useRef } from "react";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { addAdminAction, removeAdminAction, type TeamActionState } from "@/app/admin/(dashboard)/settings/actions";
import { toast } from "@/lib/store/toast-store";

interface Member {
  id: string;
  name: string;
  email: string;
  fromEnv: boolean;
}

export function TeamManager({ team, meId }: { team: Member[]; meId: string }) {
  const [added, addAction, adding] = useActionState<TeamActionState, FormData>(addAdminAction, {});
  const [removed, removeAction, removing] = useActionState<TeamActionState, FormData>(removeAdminAction, {});
  const addForm = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (added.ok) {
      addForm.current?.reset();
      toast({ title: "Admin added", description: added.message, variant: "success" });
    }
  }, [added]);

  useEffect(() => {
    if (removed.ok) toast({ title: "Admin removed", description: removed.message, variant: "success" });
    else if (removed.ok === false) toast({ title: "Couldn't remove admin", description: removed.message, variant: "danger" });
  }, [removed]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col divide-y divide-line rounded-md border border-line bg-paper-raised">
        {team.map((u) => (
          <div key={u.id} className="flex items-center justify-between gap-3 px-5 py-4">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar name={u.name} />
              <div className="min-w-0">
                <p className="truncate text-[13.5px] font-medium text-ink">
                  {u.name}
                  {u.id === meId && <span className="ms-2 text-[12px] font-normal text-ink-3">(you)</span>}
                </p>
                <p dir="ltr" className="truncate text-start text-[12.5px] text-ink-3">{u.email}</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Badge variant="neutral">Admin</Badge>
              {u.id !== meId && !u.fromEnv && team.length > 1 && (
                <form
                  action={removeAction}
                  onSubmit={(e) => {
                    if (!confirm(`Remove ${u.email} from the dashboard? Their account stays, they just can't open the dashboard anymore.`)) e.preventDefault();
                  }}
                >
                  <input type="hidden" name="id" value={u.id} />
                  <Button type="submit" variant="ghost" size="sm" disabled={removing} className="min-h-11 text-danger hover:text-danger">
                    Remove
                  </Button>
                </form>
              )}
            </div>
          </div>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserPlus className="h-4 w-4" /> Add an admin
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form ref={addForm} action={addAction} className="flex flex-col gap-4">
            <p className="text-[13px] text-ink-3">
              They can sign in to the dashboard right away with this email and password, and change the password later from Settings → Security.
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="admin-name">Name</Label>
                <Input id="admin-name" name="name" maxLength={60} autoComplete="off" required />
              </div>
              <div>
                <Label htmlFor="admin-email">Email</Label>
                <Input id="admin-email" name="email" type="email" dir="ltr" maxLength={200} autoComplete="off" required />
              </div>
            </div>
            <div className="sm:w-1/2 sm:pe-2">
              <Label htmlFor="admin-password">Password</Label>
              <Input id="admin-password" name="password" type="password" dir="ltr" minLength={8} maxLength={72} autoComplete="new-password" required />
              <p className="mt-1.5 text-[12px] text-ink-3">At least 8 characters. If the email already has an account, they keep their own password.</p>
            </div>
            {added.ok === false && (
              <p role="alert" className="rounded-sm bg-danger/10 px-3 py-2 text-[13px] text-danger">
                {added.message}
              </p>
            )}
            <div>
              <Button type="submit" disabled={adding}>
                {adding ? "Adding..." : "Add admin"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
