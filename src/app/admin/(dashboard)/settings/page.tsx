import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { getStoreSettings } from "@/lib/services/settings-service";
import { listTeam } from "@/lib/auth/admin-team";
import { TeamManager } from "@/components/admin/team-manager";
import { SettingsForm } from "@/components/admin/settings-form";
import { ChangePasswordForm } from "@/components/admin/change-password-form";
import { requireAdminPage } from "@/lib/auth/require-admin";
import { DatabaseCard } from "@/components/admin/database-card";
import { OrderNotificationsCard } from "@/components/admin/order-notifications-card";
import { db } from "@/lib/db";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export const metadata: Metadata = { title: "Settings — Admin" };

const TABS = ["general", "notifications", "team", "security"];

export default async function AdminSettingsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  const me = await requireAdminPage();
  const [storeSettings, team] = await Promise.all([getStoreSettings(), listTeam()]);
  return (
    <div className="flex flex-col gap-6 pb-10">
      <div>
        <h1 className="font-display text-2xl text-ink">Settings</h1>
        <p className="mt-0.5 text-[13px] text-ink-3">Store configuration, team access, and security.</p>
      </div>

      <Tabs defaultValue={tab && TABS.includes(tab) ? tab : "general"}>
        <TabsList>
          <TabsTrigger value="general">Store</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="team">Admin Users</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="max-w-2xl pt-7">
          <SettingsForm settings={storeSettings} />
          <div className="mt-8"><DatabaseCard kind={db().kind} /></div>
        </TabsContent>

        <TabsContent value="notifications" className="max-w-2xl pt-7">
          <OrderNotificationsCard />
        </TabsContent>

        <TabsContent value="team" className="max-w-2xl pt-7">
          <TeamManager team={team} meId={me.id} />
        </TabsContent>

        <TabsContent value="security" className="flex max-w-2xl flex-col gap-6 pt-7">
          <ChangePasswordForm email={me.email} />
          <Card>
            <CardHeader><CardTitle>Session Security</CardTitle></CardHeader>
            <CardContent className="flex flex-col gap-3 text-[13.5px] text-ink-2">
              <p className="flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5 text-success" /> Admin sessions use signed, httpOnly cookies (HMAC-SHA256).</p>
              <p className="flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5 text-success" /> Passwords are hashed with bcrypt — never stored in plain text.</p>
              <p className="flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5 text-success" /> Admin and customer areas are isolated at the routing layer.</p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
