import type { SplitProject } from "@/components/ProjectsSplit";

const nameLink =
  "text-[1.125rem] tracking-[0.01em] text-text no-underline transition-colors duration-200 group-hover:text-accent hover:text-accent";

/* The name: its own link, or plain text when the caller has made the
   whole tile one link (a link can't hold another). */
function NameLink({ project: p, inLink, className }: { project: SplitProject; inLink: boolean; className: string }) {
  if (inLink) return <span className={className}>{p.name}</span>;
  return (
    <a href={p.href} target="_blank" rel="noopener noreferrer" className={className}>
      {p.name}
    </a>
  );
}

/* The site name beside the project name, in the accent; on hover it
   wipes out of the name (.cap-link in globals.css). It repeats the name's
   own link, so it is skipped by keyboard and screen readers. */
function SiteLink({ project: p, inLink }: { project: SplitProject; inLink: boolean }) {
  if (inLink) {
    return (
      <span className="cap-link text-[0.875rem] tracking-[0.06em] whitespace-nowrap text-accent">{p.linkLabel}</span>
    );
  }
  return (
    <a
      href={p.href}
      target="_blank"
      rel="noopener noreferrer"
      tabIndex={-1}
      aria-hidden="true"
      className="cap-link text-[0.875rem] tracking-[0.06em] whitespace-nowrap text-accent no-underline"
    >
      {p.linkLabel}
    </a>
  );
}

/* Under a demo. `stacked`: name and site on one line, the blurb under it.
   `runin`: the name leads straight into the blurb as one paragraph, a line
   shorter. Lights up with the nearest
   `group` (the tile it sits in). */
export default function ProjectCaption({
  project: p,
  variant = "stacked",
  clamp = false,
  className = "",
  nameClassName = "",
  inLink = false,
}: {
  project: SplitProject;
  /* The caption sits inside a link that already covers the whole tile, so
     the name and site render as text. */
  inLink?: boolean;
  variant?: "stacked" | "runin";
  /* Extra classes for the project name, e.g. a heavier weight. */
  nameClassName?: string;
  /* Hold the blurb to two lines so tiles in a row stay level; "lg" only
     from the desktop breakpoint up. */
  clamp?: boolean | "lg";
  className?: string;
}) {
  if (variant === "runin") {
    return (
      <p
        className={`text-[1rem] leading-[1.6] font-light tracking-[0.02em] text-text-mid ${
          clamp === "lg" ? "lg:line-clamp-2" : clamp ? "line-clamp-2" : ""
        } ${className}`}
      >
        <NameLink project={p} inLink={inLink} className={`mr-[0.45em] ${nameLink} ${nameClassName}`} />
        {p.desc}
      </p>
    );
  }

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <div className="flex items-baseline gap-[0.7em]">
        <NameLink project={p} inLink={inLink} className={`${nameLink} ${nameClassName}`} />
        <SiteLink project={p} inLink={inLink} />
      </div>
      <p
        className={`text-[1rem] leading-[1.6] font-light tracking-[0.02em] text-text-mid ${
          clamp === "lg" ? "lg:line-clamp-2" : clamp ? "line-clamp-2" : ""
        }`}
      >
        {p.desc}
      </p>
    </div>
  );
}
