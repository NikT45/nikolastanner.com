import Link from "next/link";
import { Sky } from "@/components/site/Identity";

export default function NotFound() {
  return (
    <div className="relative isolate flex min-h-screen flex-col items-center justify-center overflow-x-clip px-6">
      <Sky />
      <main className="relative z-10 flex w-full max-w-[420px] flex-col gap-5 text-left">
        <p className="text-[0.875rem] tracking-[0.01em] text-text-dim">404</p>
        <h1 className="font-medium text-[clamp(1.8rem,3.4vw,2.4rem)] leading-[1.12] tracking-[-0.03em] text-text">
          nothing here
        </h1>
        <p className="text-[1.05rem] leading-[1.7] text-text-mid">
          this page doesn&rsquo;t exist, or it moved somewhere else.
        </p>
        <Link
          href="/"
          className="story-back mt-2 self-start text-[0.9375rem] tracking-[0.01em] text-accent no-underline transition-colors duration-200 hover:text-text"
        >
          &larr; back home
        </Link>
      </main>
    </div>
  );
}
