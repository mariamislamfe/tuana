import Link from "next/link";
import { Heart } from "@/components/brand/ornaments";
import type { SiteContent } from "@/lib/content/types";

export function AnnouncementBar({ announcement }: { announcement: SiteContent["announcement"] }) {
  if (!announcement.enabled || !announcement.text.trim()) return null;

  const inner = (
    <span className="flex items-center justify-center gap-3 px-4 py-2.5 text-center text-[12.5px] font-semibold tracking-wide text-paper">
      <Heart className="h-3 w-3 shrink-0 text-brand" />
      {announcement.text}
      <Heart className="h-3 w-3 shrink-0 text-brand" />
    </span>
  );

  return (
    <div className="bg-ink">
      {announcement.href ? (
        <Link href={announcement.href} className="block transition-opacity hover:opacity-85">
          {inner}
        </Link>
      ) : (
        inner
      )}
    </div>
  );
}
