import type { Metadata } from "next";
import TransitionLink from "@/components/TransitionLink";

export const metadata: Metadata = {
  title: "why i switched · nikolas tanner",
  description: "how i ended up switching to computer science.",
};

/* Long-form version of the bio's "business major" link. Same column and
   type as the home page, with the two artefacts from that summer. */
export default function Story() {
  return (
    <div className="relative isolate flex min-h-screen flex-col items-center overflow-x-clip">
      <div
        aria-hidden="true"
        className="sky vt-sky pointer-events-none absolute inset-x-0 top-0 z-0 h-[37.5vw] max-h-[540px]"
      />

      <div className="vt-content relative z-10 flex w-full justify-center px-6">
        <main className="flex w-full max-w-[640px] flex-col gap-10 pb-32 pt-16 sm:pt-24">
          <TransitionLink
            href="/"
            direction="back"
            className="story-back self-start text-[0.875rem] tracking-[0.01em] text-text-dim no-underline transition-colors duration-200 hover:text-accent"
          >
            &larr; back
          </TransitionLink>

        <header>
          <h1 className="font-medium text-[clamp(1.8rem,3.4vw,2.6rem)] leading-[1.12] tracking-[-0.03em] text-text">
            why i switched
          </h1>
        </header>

        <article className="flex flex-col gap-7 text-[clamp(1rem,1.3vw,1.2rem)] leading-[1.75] tracking-[-0.014em] text-text-mid">
          <div className="flex flex-col gap-1">
            <Line>thought i wasn&rsquo;t smart enough for comp sci</Line>
            <Line>hated being a business major</Line>
          </div>

          <figure className="flex flex-col gap-3">
            <img
              src="/best-decision.webp"
              alt="family chat: me saying i'm thinking of switching to computer science because studying business is boring, and a reply that not everything is interesting"
              width={800}
              height={845}
              className="mx-auto w-[min(100%,420px)] rounded-xl border border-rule"
            />
            <figcaption className="text-center text-[0.8125rem] text-text-dim">
              the text i sent the family chat after.
            </figcaption>
          </figure>

          <div className="flex flex-col gap-1">
            <Line>visited a friend at google one summer</Line>
            <Line>locked in</Line>
          </div>

          <figure className="flex flex-col gap-3">
            <img
              src="/guest-badge.webp"
              alt="my google guest badge from that visit, worn and taped, dated 08/12"
              width={1024}
              height={979}
              className="mx-auto w-[min(100%,360px)] drop-shadow-[0_12px_28px_rgba(26,15,30,0.25)]"
            />
          </figure>

          <Line>kept this badge stuck to my monitor for two years</Line>
        </article>

          <footer className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-rule pt-8">
            <TransitionLink
              href="/"
              direction="back"
              className="story-back text-[0.875rem] tracking-[0.01em] text-text-dim no-underline transition-colors duration-200 hover:text-accent"
            >
              &larr; back to work
            </TransitionLink>
          </footer>
        </main>
      </div>
    </div>
  );
}

/* One line of the story, greentext style: a quiet ">" hung in the margin
   so the words line up with each other. Decorative, so screen readers
   skip it. */
function Line({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex gap-2.5">
      <span aria-hidden="true" className="text-text-dim/70 select-none">
        &gt;
      </span>
      <span>{children}</span>
    </p>
  );
}
