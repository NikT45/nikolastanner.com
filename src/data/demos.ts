import type { SplitProject } from "@/components/ProjectsSplit";

/* The projects, newest first. Shared by every layout. */
export const PROJECTS = [
  {
    name: "piptrips",
    desc: "group trip planner. everyone plans the days together, votes settle the arguments, and pip helps when asked",
    video: "/projects/final/piptrips.mp4",
    poster: "/projects/final/piptrips.jpg",
    href: "https://www.piptrips.app",
    linkLabel: "piptrips.app",
    cursor: "arrow",
  },
  {
    name: "nimbit",
    desc: "chrome extension that finishes your sentences anywhere you type. ghost-text completions you accept with tab",
    video: "/projects/final/nimbit.mp4",
    poster: "/projects/final/nimbit.jpg",
    href: "https://www.usenimbit.com",
    linkLabel: "usenimbit.com",
    cursor: "tab",
  },
  {
    name: "bond",
    desc: "one question a day for couples. both answer, seal, then read each other. native swiftui",
    video: "/projects/final/bond.mp4",
    poster: "/projects/final/bond.jpg",
    href: "https://bondcouples.com",
    linkLabel: "bondcouples.com",
    cursor: "glass",
  },
  {
    name: "crestnotes",
    desc: "meeting tool for customer success. records locally so no bot joins the call, then drafts your follow-up email",
    video: "/projects/final/crestnotes.mp4",
    poster: "/projects/final/crestnotes.jpg",
    href: "https://crestnotes.com",
    linkLabel: "crestnotes.com",
    cursor: "audio",
  },
] satisfies SplitProject[];
