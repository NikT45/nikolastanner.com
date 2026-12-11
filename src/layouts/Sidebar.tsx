import DemoVideo from "@/components/DemoVideo";
import HangingBadge from "@/components/HangingBadgeLoader";
import ProjectCursor from "@/components/ProjectCursor";
import ThemeToggle from "@/components/ThemeToggle";
import type { SplitProject } from "@/components/ProjectsSplit";
import { Bio, ContactLinks, Name, Sky, Tagline } from "@/components/site/Identity";
import ProjectCaption from "@/components/site/ProjectCaption";
import { PROJECTS } from "@/data/demos";

/* The name's size. The "work" heading row is one of the name's lines
   tall, so the two share a baseline. */
const HEAD_SIZE = "clamp(2.5rem, 3.6vw, 3.25rem)";
/* Under the heading row, before the first demo: with the row's descent
   this leaves about the row gap between "work" and the videos. The
   tagline under the name starts the same distance below the name, cut to
   its cap height (globals.css, .bio-tagline), so its letters and the
   videos' top edge share one line. */
const HEAD_GAP = "16px";
/* How far a blurb's last baseline sits above the bottom of its box, less
   the same for a contact link (both measured, both fixed rem sizes): the
   contact row is lifted by this so the two baselines share one line. */
const BASELINE_SHIFT = "1.1px";

/* Spacing, all on an 8px grid. Desktop: a 32px page margin on every side,
   48px between the bio column and the demos, 24px between demos across
   (gx) and 32px between rows (gy). Phones: 24px side margins.

   CAP is the height of a caption under its demo (measured: the gap, the
   name line and two clamped blurb lines, so the grid ends exactly where
   the sums say). */
const GX = "24px";
const GY = "32px";
const CAP = "94.2px";

/* The bio is pinned in a left column; the demos fill the rest as a 2x2
   grid, and on desktop the whole page fits one screen. Below lg it
   becomes one column: bio, then the demos, and the page scrolls. */
export default function SidebarLayout() {
  return (
    <div className="sidebar-page relative isolate min-h-screen overflow-x-clip lg:h-svh lg:min-h-0 lg:overflow-hidden">
      <Sky className="vt-sky absolute inset-x-0 top-0 z-0 h-[37.5vw] max-h-[540px]" />
      <div className="vt-content relative z-10 w-full">
        <div
          /* The bio column and the demo grid are sized from the viewport and
             centred together as one block, so the gap between them is always
             --sgap and any spare width becomes equal margins outside, never
             a hole in the middle. */
          className="mx-auto grid max-w-[1600px] px-6 lg:grid-cols-[var(--side)_auto] lg:justify-center lg:gap-x-[var(--sgap)] lg:px-8"
        style={
          {
            "--side": "clamp(300px, 28vw, 400px)",
            "--sgap": "48px",
            "--hs": HEAD_SIZE,
            /* On the container rather than the demos, so the bio column can
               line its foot up with where the grid ends.
               A demo column is the smaller of two widths: half of what the
               viewport leaves beside the bio column (page padding, bio
               column, the gap to it and the gap between demos taken out),
               and what half the usable height allows at 16:9 (top and
               bottom padding, the heading row, row gap and caption taken
               out). */
            "--gx": GX,
            "--gy": GY,
            "--cap": CAP,
            /* the heading's line box and the space under it */
            "--top": `calc(var(--hs) * 1.08 + ${HEAD_GAP})`,
            "--row": "calc((100svh - 32px - 40px - var(--top) - var(--gy)) / 2)",
            "--col":
              "min(calc((min(100vw, 1600px) - 64px - var(--side) - var(--sgap) - var(--gx)) / 2), calc((var(--row) - var(--cap)) * 16 / 9))",
            /* from the grid's last baseline to the bottom of the screen */
            "--foot": `calc(100svh - 32px - var(--top) - 2 * (var(--col) * 9 / 16 + var(--cap)) - var(--gy) + ${BASELINE_SHIFT})`,
          } as React.CSSProperties
        }
      >
        <BioColumn />
        <main className="pt-14 pb-40 lg:h-svh lg:pt-8">
          <WorkHeading />
          <div className="demo-grid grid grid-cols-1 content-start gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-[repeat(2,var(--col))] lg:gap-x-[var(--gx)] lg:gap-y-[var(--gy)]">
            {PROJECTS.map((p) => (
              <Demo key={p.name} project={p} />
            ))}
          </div>
        </main>
        </div>
      </div>
      <ProjectCursor />
    </div>
  );
}

/* Name, tagline and bio in one run down the column; the contact links
   drop to its foot, their baseline level with the last demo blurb's. */
function BioColumn() {
  return (
    <aside className="flex flex-col pt-16 sm:pt-24 lg:sticky lg:top-0 lg:h-svh lg:self-start lg:pt-8 lg:pb-[var(--foot)]">
      <Name className="text-[clamp(2.5rem,3.6vw,3.25rem)]" />
      <Tagline className="bio-tagline mt-4 text-[clamp(1.05rem,1.3vw,1.2rem)]" />
      <div data-badge-ceiling className="mt-10 flex max-w-[34ch] flex-col gap-4 text-[clamp(1rem,1.3vw,1.2rem)] leading-[1.75] tracking-[-0.014em] text-text-mid lg:max-w-none">
        <Bio />
      </div>
      <BadgeSlot />
      <ContactLinks className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 lg:mt-auto" />
    </aside>
  );
}

/* The old guest badge, hanging in the empty stretch between the bio and
   the contact links. The slot takes that stretch (so the links stay at the
   column's foot) and the canvas overlays it, centred, as big as the slot
   allows up to 440px: the pin sits at the canvas centre with room for a
   full swing round it, and capping it to the slot keeps the canvas off
   the bio and links on shorter screens, where it would eat their clicks.
   Desktop only: the stacked phone layout has no empty stretch for it. */
const BadgeSlot = () => (
  <div className="relative hidden min-h-0 lg:block lg:flex-1">
    <HangingBadge className="absolute top-1/2 left-[115px] aspect-square h-[min(100%,440px)] -translate-x-1/2 -translate-y-1/2" />
  </div>
);

/* A section label, a step below the name: smaller, but on the name's
   baseline. The h2 keeps the name's size and line height as an empty
   strut, so its line box and baseline match the name's whatever size the
   word itself is. The theme switch closes the row at the top right
   (globals.css hides the fixed one here on desktop). */
const WorkHeading = () => (
  <div className="relative" style={{ marginBottom: HEAD_GAP }}>
    <h2 className="font-normal text-[length:var(--hs)] leading-[1.08] text-text">
      <span className="text-[clamp(1.5rem,1.9vw,1.75rem)] tracking-[-0.025em]">work</span>
    </h2>
    {/* The sky is deepest in this corner, so the switch steps up from the
        dim text colour to stay visible on it. The wrapper does the hiding:
        on the button itself its own inline-flex would beat `hidden`. */}
    <span className="absolute right-0 bottom-[calc(var(--hs)*0.38-18px)] -mr-2.5 hidden lg:block">
      <ThemeToggle inline className="text-text-mid! hover:text-accent! focus-visible:text-accent!" />
    </span>
  </div>
);

/* Each project is one link from the top of its demo to the end of its
   blurb, carrying the project's cursor (ProjectCursor finds the nearest
   data-cursor), so the whole tile is clickable and shows that cursor. On
   desktop the blurbs hold to two lines so every row is the height the
   sizing above assumed; phones scroll, so they keep the whole blurb. */
function Demo({ project: p }: { project: SplitProject }) {
  return (
    <a
      href={p.href}
      target="_blank"
      rel="noopener noreferrer"
      data-cursor={p.cursor}
      className="demo-tile group flex flex-col gap-3 rounded-[10px] no-underline outline-offset-6"
    >
      <DemoVideo project={p} />
      <ProjectCaption project={p} inLink clamp="lg" />
    </a>
  );
}
