import Image from "next/image";
import Link from "next/link";
import type { Category } from "@/lib/types";
import { Reveal } from "@/components/ui/reveal";
import { Bow } from "@/components/brand/ornaments";
import { ScrollScene } from "@/components/ui/scroll-scene";

/**
 * Categories as a full-width strip of square tiles that touch edge to edge.
 * The photo inside each tile drifts slightly against the scroll.
 */
export function CategoryGrid({ categories, eyebrow, heading }: { categories: Category[]; eyebrow: string; heading: string }) {
  if (categories.length === 0) return null;
  const n = categories.length;
  // Phones: 2 across, big enough to read and tap. With an odd count the first
  // category spans the full width as a wide banner, so the tiles still fill
  // the screen edge to edge. Wider screens: all in one row, up to 6.
  const mobileCols = n === 1 ? 1 : 2;
  const wideFirst = n > 1 && n % 2 === 1;
  const cols = Math.min(n, 6);

  return (
    <section className="py-14 sm:py-20">
      <Reveal className="mb-8 px-4 text-center sm:mb-10">
        <p className="inline-flex items-center gap-2 font-script text-[22px] font-bold leading-none text-accent">
          <Bow className="h-3.5 w-4.5 text-accent" sway={false} /> {eyebrow}
        </p>
        <h2 className="mt-2 font-display text-4xl font-semibold text-ink sm:text-5xl">{heading}</h2>
      </Reveal>

      <ScrollScene
        className="cat-scene grid grid-cols-[repeat(var(--m),minmax(0,1fr))] sm:grid-cols-[repeat(var(--n),minmax(0,1fr))]"
        style={{ "--m": mobileCols, "--n": cols } as React.CSSProperties}
      >
        {categories.map((c, i) => (
          <Link
            key={c.id}
            href={`/category/${c.slug}`}
            className={`group relative block overflow-hidden bg-surface outline-none sm:col-span-1 sm:aspect-square ${wideFirst && i === 0 ? "col-span-2 aspect-[2/1]" : "aspect-square"}`}
          >
            {c.imageUrl && (
              <div className="cat-img absolute inset-0">
                <Image
                  src={c.imageUrl}
                  alt=""
                  fill
                  sizes={`(min-width: 640px) ${Math.ceil(100 / cols)}vw, ${wideFirst && i === 0 ? 100 : Math.ceil(100 / mobileCols)}vw`}
                  className="object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.06]"
                />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-ink/55 via-ink/5 to-transparent transition-opacity duration-500 group-hover:opacity-80" />
            <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6 lg:p-8">
              <h3 className="font-display text-[24px] font-semibold leading-tight text-white drop-shadow-sm sm:text-[28px] lg:text-[34px]">{c.name}</h3>
              <span className="mt-1 inline-block text-[14px] font-semibold text-white/90 underline-offset-4 group-hover:underline">Shop now</span>
            </div>
            <span className="pointer-events-none absolute inset-0 ring-inset ring-accent group-focus-visible:ring-4" />
          </Link>
        ))}
      </ScrollScene>
    </section>
  );
}
