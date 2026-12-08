"use client";

import { useActionState, useEffect, useRef } from "react";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { changeAdminPasswordAction, type ChangePasswordState } from "@/app/admin/(dashboard)/settings/actions";
import { toast } from "@/lib/store/toast-store";

export function ChangePasswordForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState<ChangePasswordState, FormData>(changeAdminPasswordAction, {});
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      toast({ title: "Password changed", description: "Use your new password next time you sign in.", variant: "success" });
    }
  }, [state]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <KeyRound className="h-4 w-4" /> Change password
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form ref={formRef} action={action} className="flex flex-col gap-4">
          <p className="text-[13px] text-ink-3">
            Signed in as <span dir="ltr" className="font-medium text-ink-2">{email}</span>
          </p>
          {/* Helps password managers attach the new password to the right account. */}
          <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
          <div>
            <Label htmlFor="currentPassword">Current password</Label>
            <Input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" required />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="newPassword">New password</Label>
              <Input id="newPassword" name="newPassword" type="password" autoComplete="new-password" minLength={8} maxLength={72} required />
            </div>
            <div>
              <Label htmlFor="confirmPassword">Confirm new password</Label>
              <Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} maxLength={72} required />
            </div>
          </div>
          <p className="text-[12px] text-ink-3">At least 8 characters.</p>
          {state.error && (
            <p role="alert" className="rounded-sm bg-danger/10 px-3 py-2 text-[13px] text-danger">
              {state.error}
            </p>
          )}
          <div>
            <Button type="submit" disabled={pending}>
              {pending ? "Changing..." : "Change password"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
