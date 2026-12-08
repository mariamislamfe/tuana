"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Reveal } from "@/components/ui/reveal";
import { Sparkle } from "@/components/ui/sparkle";
import { Bow, RisingHearts } from "@/components/brand/ornaments";
import { toast } from "@/lib/store/toast-store";
import type { SiteContent } from "@/lib/content/types";

export function Newsletter({ newsletter }: { newsletter: SiteContent["home"]["newsletter"] }) {
  const [email, setEmail] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    toast({ title: newsletter.successTitle, description: newsletter.successBody, variant: "success" });
    setEmail("");
  }

  return (
    <section className="relative overflow-hidden border-t border-line bg-ink">
      <RisingHearts count={12} className="text-brand/45" />
      <Sparkle className="absolute left-[10%] top-10 h-6 w-6 text-brand/60" />
      <Sparkle className="absolute bottom-12 right-[12%] h-8 w-8 text-brand/50" delay={1200} />
      <Reveal className="relative mx-auto max-w-[1440px] px-4 py-16 text-center sm:px-6 sm:py-20 lg:px-10">
        <Bow className="mx-auto mb-3 h-12 w-16 text-brand" fill="color-mix(in srgb, var(--color-brand) 25%, transparent)" />
        <p className="font-script text-[24px] font-bold leading-none text-brand">{newsletter.eyebrow}</p>
        <h2 className="mx-auto mt-3 max-w-lg font-display text-4xl font-semibold text-paper sm:text-5xl">{newsletter.heading}</h2>
        <p className="mx-auto mt-3 max-w-sm text-[14.5px] text-paper/70">{newsletter.body}</p>
        <form onSubmit={handleSubmit} className="mx-auto mt-7 flex max-w-md flex-col gap-2.5 sm:flex-row">
          <Input
            type="email"
            required
            placeholder="you@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-11 rounded-full border-paper/20 bg-paper/10 px-5 text-paper placeholder:text-paper/50 focus:border-brand"
          />
          <Button type="submit" variant="accent" className="btn-sheen sm:w-fit sm:shrink-0">
            {newsletter.buttonLabel}
          </Button>
        </form>
      </Reveal>
    </section>
  );
}
