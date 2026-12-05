import CopyButton from "@/components/CopyButton";
import ImageReveal from "@/components/ImageReveal";
import { BrandWord } from "@/components/InlineIcon";
import NameCard from "@/components/NameCard";
import Tooltip from "@/components/Tooltip";

/* The building blocks every layout arranges differently: name, Chinese
   name, tagline, bio and contact links. Copy lives here once. */

/* "nikolas" folds to "nik" on hover. Size comes from the caller.
   `stacked` breaks before "tanner", so a large setting keeps its two lines
   instead of rejoining once the fold makes the first word short. */
export function Name({
  className = "text-[clamp(2.2rem,4vw,3.2rem)]",
  stacked = false,
}: {
  className?: string;
  stacked?: boolean;
}) {
  return (
    <h1
      className={`group cursor-default font-light leading-[1.08] tracking-[-0.01em] text-text will-change-transform [backface-visibility:hidden] ${className}`}
    >
      nik
      <span className="inline-block max-w-[3em] overflow-hidden whitespace-nowrap align-bottom opacity-100 transition-[max-width,opacity] duration-[700ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:max-w-0 group-hover:opacity-0">
        olas
      </span>
      {stacked ? <br /> : " "}
      tanner
    </h1>
  );
}

export function Hanzi({ className = "mt-1.5" }: { className?: string }) {
  return (
    <p className={`text-[1.125rem] tracking-[0.08em] text-accent-deep ${className}`}>
      <Tooltip bare width={360} content={<NameCard />}>
        唐旭东
      </Tooltip>
    </p>
  );
}

export function Tagline({ className = "" }: { className?: string }) {
  return (
    <p className={`font-light leading-[1.75] text-text ${className}`}>
      incoming swe @
      <BrandWord brand="google">google</BrandWord>{" "}
      on
      <BrandWord brand="youtube">youtube</BrandWord>
    </p>
  );
}

/* The two bio lines. Rendered as siblings so the caller sets the gap. */
export function Bio() {
  return (
    <>
      <p>
        currently building consumer apps. previously interned on the
        <BrandWord brand="edge-gallery">ai edge gallery</BrandWord>{" "}
        team, where i built a desktop ai app end to end.
      </p>
      <p>
        <ImageReveal
          src="/best-decision.webp"
          alt="family chat: me saying i'm thinking of switching to computer science because studying business is boring"
          width={800}
          height={845}
          href="/story"
        >
          used to be a business major lol
        </ImageReveal>
      </p>
    </>
  );
}

const link =
  "text-[0.9375rem] tracking-[0.14em] text-accent no-underline transition-colors duration-200 hover:text-text";

/* email (with copy), github, linkedin as short labels. */
export function ContactLinks({ className = "flex flex-wrap items-center gap-x-5 gap-y-2" }: { className?: string }) {
  return (
    <nav aria-label="contact" className={className}>
      <span className="inline-flex items-center gap-1">
        <a href="mailto:ntanner@fordham.edu" className={link}>
          email
        </a>
        <CopyButton
          text="ntanner@fordham.edu"
          label="copy email"
          className="text-accent hover:text-text focus-visible:text-text"
        />
      </span>
      <a href="https://github.com/NikT45" target="_blank" rel="noopener noreferrer" className={link}>
        github
      </a>
      <a href="https://linkedin.com/in/niktanner" target="_blank" rel="noopener noreferrer" className={link}>
        linkedin
      </a>
    </nav>
  );
}

/* The header sky band, the same in every layout unless a layout draws it
   itself. */
export function Sky({ className = "absolute inset-x-0 top-0 z-0 h-[37.5vw] max-h-[540px]" }: { className?: string }) {
  return <div aria-hidden="true" className={`sky pointer-events-none ${className}`} />;
}
