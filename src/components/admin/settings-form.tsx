"use client";

import { useState, useTransition } from "react";
import type { StoreSettings } from "@/lib/data/store-settings";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { updateStoreSettingsAction } from "@/app/admin/(dashboard)/settings/actions";
import { toast } from "@/lib/store/toast-store";

export function SettingsForm({ settings }: { settings: StoreSettings }) {
  const [pending, startTransition] = useTransition();
  const [orderNotifications, setOrderNotifications] = useState(settings.orderNotifications);
  const [lowStockNotifications, setLowStockNotifications] = useState(settings.lowStockNotifications);

  function handleSubmit(formData: FormData) {
    formData.set("orderNotifications", orderNotifications ? "on" : "off");
    formData.set("lowStockNotifications", lowStockNotifications ? "on" : "off");
    startTransition(async () => {
      const result = await updateStoreSettingsAction(formData);
      if (result.ok) toast({ title: "Settings saved", variant: "success" });
      else toast({ title: "Couldn't save settings", description: result.message, variant: "danger" });
    });
  }

  return (
    <form action={handleSubmit} className="flex flex-col gap-8">
      <section>
        <h2 className="mb-4 text-[14px] font-semibold text-ink">General</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="storeName">Store name</Label>
            <Input id="storeName" name="storeName" defaultValue={settings.storeName} />
          </div>
          <div>
            <Label htmlFor="supportEmail">Support email</Label>
            <Input id="supportEmail" name="supportEmail" type="email" defaultValue={settings.supportEmail} />
          </div>
          <div>
            <Label htmlFor="currency">Currency</Label>
            <Input id="currency" name="currency" defaultValue={settings.currency} />
          </div>
          <div>
            <Label htmlFor="timezone">Timezone</Label>
            <Input id="timezone" name="timezone" defaultValue={settings.timezone} />
          </div>
        </div>
      </section>

      <section className="border-t border-line pt-6">
        <h2 className="mb-4 text-[14px] font-semibold text-ink">Shipping &amp; Tax</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="freeShippingThreshold">Free shipping over (EGP)</Label>
            <Input id="freeShippingThreshold" name="freeShippingThreshold" type="number" step="0.01" defaultValue={settings.freeShippingThreshold} />
          </div>
          <div>
            <Label htmlFor="flatShippingRate">Backup shipping rate (EGP), used only if Bosta&apos;s price can&apos;t be loaded</Label>
            <Input id="flatShippingRate" name="flatShippingRate" type="number" step="0.01" defaultValue={settings.flatShippingRate} />
          </div>
          <div>
            <Label htmlFor="taxRate">Tax rate (%)</Label>
            <Input id="taxRate" name="taxRate" type="number" step="0.01" defaultValue={settings.taxRate} />
          </div>
        </div>
      </section>

      <section className="border-t border-line pt-6">
        <h2 className="text-[14px] font-semibold text-ink">Deposit &amp; payment number</h2>
        <p className="mb-4 mt-1 text-[12.5px] text-ink-3">
          Customers transfer this share of the order by wallet (Vodafone Cash…) or InstaPay to the number below. The rest is collected in cash
          by the courier. Set 0 for plain cash on delivery.
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="depositPercent">Deposit (%)</Label>
            <Input id="depositPercent" name="depositPercent" type="number" min={0} max={100} step={1} dir="ltr" defaultValue={settings.depositPercent ?? 25} />
          </div>
          <div>
            <Label htmlFor="walletNumber">Wallet number (Vodafone Cash…)</Label>
            <Input id="walletNumber" name="walletNumber" type="tel" inputMode="tel" dir="ltr" placeholder="01012345678" maxLength={15} defaultValue={settings.walletNumber ?? ""} />
          </div>
          <div>
            <Label htmlFor="instapayAddress">InstaPay number or address</Label>
            <Input id="instapayAddress" name="instapayAddress" dir="ltr" placeholder="Same as wallet, or name@instapay" maxLength={50} defaultValue={settings.instapayAddress ?? ""} />
          </div>
        </div>
      </section>

      <section className="border-t border-line pt-6">
        <h2 className="mb-4 text-[14px] font-semibold text-ink">Inventory</h2>
        <div className="max-w-xs">
          <Label htmlFor="lowStockThreshold">Low stock threshold (units)</Label>
          <Input id="lowStockThreshold" name="lowStockThreshold" type="number" defaultValue={settings.lowStockThreshold} />
        </div>
      </section>

      <section className="border-t border-line pt-6">
        <h2 className="mb-4 text-[14px] font-semibold text-ink">Notifications</h2>
        <div className="flex flex-col gap-3">
          <label className="flex items-center justify-between rounded-sm border border-line px-3.5 py-3">
            <div>
              <p className="text-[13.5px] text-ink">New order alerts</p>
              <p className="text-[12px] text-ink-3">Email the team when a new order comes in.</p>
            </div>
            <Switch checked={orderNotifications} onCheckedChange={setOrderNotifications} />
          </label>
          <label className="flex items-center justify-between rounded-sm border border-line px-3.5 py-3">
            <div>
              <p className="text-[13.5px] text-ink">Low stock alerts</p>
              <p className="text-[12px] text-ink-3">Notify when a variant drops below its threshold.</p>
            </div>
            <Switch checked={lowStockNotifications} onCheckedChange={setLowStockNotifications} />
          </label>
        </div>
      </section>

      <section className="border-t border-line pt-6">
        <h2 className="text-[14px] font-semibold text-ink">Tracking pixels</h2>
        <p className="mb-4 mt-1 text-[12.5px] text-ink-3">
          One ID per line (up to 5 each). Leave empty to turn tracking off. The store sends page views, add to cart, checkout and
          purchases to every pixel listed here.
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="metaPixelIds">Meta Pixel IDs (Facebook / Instagram)</Label>
            <Textarea
              id="metaPixelIds"
              name="metaPixelIds"
              rows={3}
              dir="ltr"
              spellCheck={false}
              placeholder="1234567890123456"
              defaultValue={(settings.metaPixelIds ?? []).join("\n")}
            />
            <p className="mt-1 text-[12px] text-ink-3">Digits only — from Meta Events Manager.</p>
          </div>
          <div>
            <Label htmlFor="tiktokPixelIds">TikTok Pixel IDs</Label>
            <Textarea
              id="tiktokPixelIds"
              name="tiktokPixelIds"
              rows={3}
              dir="ltr"
              spellCheck={false}
              placeholder="C4ABC123DEF4567890"
              defaultValue={(settings.tiktokPixelIds ?? []).join("\n")}
            />
            <p className="mt-1 text-[12px] text-ink-3">Letters and digits — from TikTok Events Manager.</p>
          </div>
        </div>
      </section>

      <div>
        <Button type="submit" disabled={pending}>{pending ? "Saving..." : "Save Changes"}</Button>
      </div>
    </form>
  );
}
