import type { CSSProperties, ReactNode } from "react";

export type Brand = "google" | "youtube" | "edge-gallery";

/* The text face's space (measured in Figtree; Inter's is near enough):
   the gap a plain " " leaves. Where a real " "
   already sits beside an icon (kept: it is where a line may break), a
   margin adds only the difference from it. */
const WORD_SPACE = 0.25;
const beyondSpace = (em: number) => `${(em - WORD_SPACE).toFixed(3)}em`;

/* A word and its brand mark inside a sentence: the mark as a die-cut
   sticker, then the word. SPACE is the gap on each side of the sticker,
   from its white edge, in em; OPTICAL adds a little beside the squarer
   marks. nowrap keeps a sticker from being stranded at the end of a line.
   Callers must not put their own space before it: it brings its own. */
const SPACE = { left: 0.3, right: 0.3 };

export function BrandWord({ brand, children }: { brand: Brand; children: ReactNode }) {
  return (
    <>
      {" "}
      <span className="whitespace-nowrap">
        <Sticker brand={brand} style={{ marginLeft: beyondSpace(SPACE.left + OPTICAL[brand]) }} />
        {/* The named things carry the emphasis: full-strength text against
            the muted sentence around them, at the same weight. */}
        <span className="text-text" style={{ marginLeft: `${SPACE.right + OPTICAL[brand]}em` }}>
          {children}
        </span>
      </span>
    </>
  );
}

/* Not on the site at the moment, kept as an alternative: a capsule in the
   accent's tint holding the mark as a one-colour glyph in a solid accent
   circle, then the word in the accent, like a tagged value in a stats
   summary. The word carries the baseline (the circle has none), so it
   lines up with the sentence; the circle is centred on the capsule.
   A drop-in for BrandWord. */
export function BrandBadge({ brand, children }: { brand: Brand; children: ReactNode }) {
  return (
    <>
      {" "}
      <span
        className="inline-flex items-center rounded-full bg-pill py-[0.08em] align-baseline leading-[1.3] font-medium whitespace-nowrap text-accent"
        style={{ paddingLeft: "0.17em", paddingRight: "0.5em", gap: "0.28em" }}
      >
        <Glyph brand={brand} />
        <span className="self-baseline">{children}</span>
      </span>
    </>
  );
}

/* Every mark is centred on one line, MID above the baseline, whatever its
   size: a mark of height h is set at vertical-align MID - h/2. Inter's
   capitals are 0.727em and its lowercase 0.546em, so their midlines are
   0.364em and 0.273em. The copy is all lowercase, so the capitals' midline (the
   usual icon convention) rode visibly high and the lowercase one sank the
   marks under the baseline; 0.3em, between them, lines up with the "@"
   and reads as centred (tuned in Figtree at 0.3; raised to 0.32 for Inter's
   taller x-height, the same point between the two midlines).
   Each mark is an inline-block whose only content is a block SVG, so its
   baseline is its bottom edge and vertical-align moves exactly that edge.
   SCALE sets the stickers' size against the text (tuned by eye: 1.4x the
   marks' cap-height drawing). */
const MID = 0.32;
const SCALE = 1.4;
const centred = (h: number) => ({
  height: `${(h * SCALE).toFixed(3)}em`,
  verticalAlign: `${(MID - (h * SCALE) / 2).toFixed(3)}em`,
});

/* A die-cut sticker: the mark on a white backing that follows its outline
   STICKER_EDGE out on every side, with a soft shadow under it. The
   backing is the mark's own shapes again, filled and stroked white with
   round joins, so it is vector and as smooth as the mark (a pixel filter
   that grew the silhouette came out jagged). The G's backing is a circle:
   its outline is one, and a border this thick closes its notch anyway.
   The box includes the border, so nothing is clipped and the spacing is
   measured from the white edge. */
/* Extra space on both sides of a sticker, in em, on top of SPACE. The
   G's sticker is a circle, which only touches its box at four points, so
   the space beside it looks wider than the same space beside a rounded
   rectangle or square; the squarer two get a little more so all three
   look evenly spaced. */
const OPTICAL: Record<Brand, number> = { google: 0, youtube: 0.06, "edge-gallery": 0.06 };

/* em, before SCALE: about 3.5px on the page */
const STICKER_EDGE = 0.15;

type Paint = {
  fill: string;
  stroke?: string;
  strokeWidth?: number;
  strokeLinejoin?: "round";
  vectorEffect?: "non-scaling-stroke";
};
const STICKERS: Record<
  Brand,
  { h: number; box: [number, number, number, number]; backing: (p: Paint) => ReactNode; art: ReactNode }
> = {
  google: {
    h: 0.78,
    box: [0, 0, 250, 256],
    backing: (p) => <circle cx="125" cy="128" r="128" {...p} />,
    art: <image href="/Google_Favicon_2025.svg.webp" width="250" height="256" />,
  },
  youtube: {
    h: 0.7,
    box: [0, 0, 24, 17],
    backing: (p) => <path d={YOUTUBE_FRAME} {...p} />,
    art: <YouTubeShapes />,
  },
  "edge-gallery": {
    h: 0.8,
    box: [3.4, 4.2, 300, 300],
    /* the shapes plus their hull (a rounded square through the four
       corner shapes, just outside them all), so the outline doesn't dip
       between them or bulge round them */
    backing: (p) => (
      <>
        <rect x="3.5" y="10" width="300" height="288" rx="62" {...p} />
        <GalleryShapes paint={() => p} />
      </>
    ),
    art: <GalleryShapes paint={(fill) => ({ fill, ...GALLERY_EDGE })} />,
  },
};

function Sticker({ brand, style }: { brand: Brand; style?: CSSProperties }) {
  const s = STICKERS[brand];
  const [x, y, w, h] = s.box;
  const pad = (STICKER_EDGE * h) / s.h; /* the edge in the drawing's units */
  return (
    <span
      aria-hidden="true"
      className="inline-block"
      style={{ ...centred(s.h + 2 * STICKER_EDGE), ...style }}
    >
      <svg
        viewBox={`${x - pad} ${y - pad} ${w + 2 * pad} ${h + 2 * pad}`}
        width={w + 2 * pad}
        height={h + 2 * pad}
        className="block h-full w-auto overflow-visible drop-shadow-[0_0.04em_0.05em_rgb(0_0_0/0.22)]"
      >
        {s.backing({ fill: "#fff", stroke: "#fff", strokeWidth: 2 * pad, strokeLinejoin: "round" })}
        {s.art}
      </svg>
    </span>
  );
}

/* A brand as a one-colour glyph (the page background) in an accent
   circle, for the badge. The G is Google's four-segment G drawn in one
   colour; YouTube's
   frame has the play triangle cut out; the gallery is its four shapes. */
const GLYPH = 1.1;
const GOOGLE_G =
  "M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5zM46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65zM10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19zM24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z";
function Glyph({ brand }: { brand: Brand }) {
  const glyph =
    brand === "google" ? (
      <svg viewBox="0 0 48 48" aria-hidden="true" className="block h-[54%] w-auto">
        <path d={GOOGLE_G} fill="currentColor" />
      </svg>
    ) : brand === "youtube" ? (
      <svg viewBox="0 0 24 17" aria-hidden="true" className="block w-[56%] h-auto">
        <path d={`${YOUTUBE_FRAME}${YOUTUBE_PLAY}`} fill="currentColor" fillRule="evenodd" />
      </svg>
    ) : (
      <svg viewBox="3.4 4.2 300 300" aria-hidden="true" className="block h-[54%] w-auto">
        <GalleryShapes paint={() => ({ fill: "currentColor" })} />
      </svg>
    );
  return (
    <span
      aria-hidden="true"
      className="grid shrink-0 place-items-center rounded-full bg-accent text-bg"
      style={{ width: `${GLYPH}em`, height: `${GLYPH}em` }}
    >
      {glyph}
    </span>
  );
}

/* YouTube play button: red rounded rect with a white triangle. */
const YOUTUBE_FRAME =
  "M23.5 2.7a3 3 0 0 0-2.1-2.1C19.5 0 12 0 12 0S4.5 0 2.6.6A3 3 0 0 0 .5 2.7C0 4.6 0 8.5 0 8.5s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1c.5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8Z";
const YOUTUBE_PLAY = "M9.6 12.1 15.8 8.5 9.6 4.9v7.2Z";
function YouTubeShapes() {
  return (
    <>
      <path d={YOUTUBE_FRAME} fill="#ff0033" />
      <path d={YOUTUBE_PLAY} fill="#fff" />
    </>
  );
}
/* The AI Edge Gallery mark, traced from the old galleryIcon.png. That PNG
   had been stretched about 4% taller than it was wide (its green circle
   measured 130 x 135), so the trace undoes the stretch first: the circle
   is a circle and the capsule sits at exactly 45 degrees. Every edge is
   within about half a pixel of the source at 308px. The yellow and blue
   shapes are 6- and 4-lobed curves (a radius plus a few harmonics,
   sampled into smooth beziers). Each shape carries a 1px hairline,
   non-scaling so it stays one pixel at any size, which mostly matters for
   the yellow against a white tile. */
const GALLERY_YELLOW =
  "M129.5 78.4C129.5 79.6 129.6 80.9 129.8 82.2C129.9 83.5 130.2 84.8 130.4 86.2C130.5 87.5 130.7 88.9 130.9 90.3C131.1 91.7 131.2 93.1 131.4 94.6C131.6 96.0 131.9 97.6 132.1 99.1C132.2 100.6 132.4 102.3 132.3 103.8C132.3 105.3 132.1 106.9 131.7 108.3C131.3 109.7 130.7 111.1 129.9 112.4C129.2 113.7 128.3 114.9 127.2 116.0C126.2 117.0 125.0 118.0 123.7 118.8C122.4 119.6 120.9 120.3 119.5 120.9C118.1 121.5 116.6 122.1 115.2 122.6C113.8 123.2 112.5 123.8 111.2 124.3C110.0 124.9 108.7 125.4 107.4 125.9C106.2 126.4 104.9 126.9 103.7 127.4C102.5 127.9 101.3 128.4 100.2 129.0C99.1 129.7 98.1 130.4 97.0 131.2C96.0 132.0 95.0 132.9 93.9 133.7C92.8 134.6 91.7 135.4 90.6 136.2C89.5 137.1 88.3 137.9 87.2 138.8C86.0 139.7 84.8 140.8 83.5 141.7C82.3 142.6 81.0 143.5 79.6 144.2C78.3 144.9 76.8 145.5 75.4 145.9C73.9 146.3 72.4 146.5 71.0 146.5C69.5 146.5 68.0 146.3 66.5 145.9C65.1 145.6 63.6 145.0 62.3 144.2C60.9 143.5 59.6 142.6 58.4 141.7C57.1 140.8 55.9 139.7 54.8 138.8C53.6 137.9 52.4 137.1 51.3 136.2C50.2 135.4 49.1 134.6 48.0 133.7C47.0 132.9 45.9 132.0 44.9 131.2C43.8 130.4 42.8 129.7 41.7 129.0C40.6 128.4 39.4 127.9 38.2 127.4C37.0 126.8 35.7 126.4 34.5 125.9C33.2 125.4 32.0 124.8 30.7 124.3C29.4 123.8 28.1 123.2 26.7 122.6C25.3 122.1 23.8 121.6 22.4 120.9C21.0 120.3 19.5 119.6 18.2 118.8C17.0 118.0 15.7 117.0 14.7 116.0C13.6 114.9 12.7 113.7 12.0 112.4C11.2 111.1 10.6 109.7 10.2 108.3C9.8 106.9 9.6 105.3 9.6 103.8C9.5 102.3 9.7 100.6 9.9 99.1C10.0 97.6 10.3 96.0 10.5 94.6C10.7 93.1 10.8 91.7 11.0 90.3C11.2 88.9 11.4 87.5 11.5 86.2C11.7 84.8 12.0 83.5 12.1 82.2C12.3 80.9 12.4 79.6 12.4 78.4C12.5 77.1 12.3 75.8 12.1 74.5C12.0 73.2 11.7 71.9 11.6 70.5C11.4 69.2 11.2 67.8 11.0 66.4C10.9 65.0 10.7 63.6 10.5 62.2C10.3 60.7 10.0 59.2 9.8 57.6C9.7 56.1 9.5 54.5 9.6 52.9C9.6 51.4 9.8 49.9 10.3 48.4C10.7 47.0 11.3 45.6 12.0 44.3C12.7 43.0 13.6 41.8 14.7 40.8C15.7 39.7 16.9 38.7 18.2 37.9C19.5 37.1 21.0 36.5 22.4 35.8C23.8 35.2 25.3 34.7 26.7 34.1C28.1 33.5 29.4 33.0 30.7 32.4C32.0 31.9 33.2 31.3 34.5 30.8C35.7 30.3 37.0 29.9 38.2 29.4C39.4 28.8 40.6 28.3 41.7 27.7C42.8 27.1 43.8 26.3 44.9 25.5C45.9 24.7 47.0 23.8 48.0 23.0C49.1 22.2 50.2 21.4 51.3 20.5C52.4 19.7 53.6 18.8 54.8 17.9C55.9 17.0 57.1 16.0 58.4 15.1C59.6 14.2 60.9 13.2 62.3 12.5C63.6 11.8 65.1 11.2 66.5 10.8C68.0 10.5 69.5 10.3 71.0 10.3C72.4 10.3 73.9 10.4 75.4 10.8C76.8 11.2 78.3 11.8 79.6 12.5C81.0 13.2 82.3 14.2 83.5 15.1C84.8 16.0 86.0 17.0 87.2 17.9C88.3 18.8 89.5 19.6 90.6 20.5C91.7 21.3 92.8 22.2 93.9 23.0C95.0 23.8 96.0 24.7 97.0 25.5C98.1 26.3 99.1 27.1 100.2 27.7C101.3 28.3 102.5 28.8 103.7 29.4C104.9 29.9 106.2 30.3 107.4 30.8C108.7 31.3 109.9 31.9 111.2 32.4C112.5 33.0 113.8 33.5 115.2 34.1C116.6 34.7 118.1 35.2 119.5 35.8C120.9 36.4 122.4 37.1 123.7 37.9C125.0 38.7 126.2 39.7 127.2 40.8C128.3 41.8 129.2 43.0 129.9 44.3C130.7 45.6 131.3 47.0 131.7 48.4C132.1 49.9 132.3 51.4 132.4 52.9C132.4 54.5 132.2 56.1 132.1 57.6C131.9 59.2 131.6 60.7 131.4 62.2C131.2 63.6 131.1 65.0 130.9 66.4C130.7 67.8 130.6 69.2 130.4 70.5C130.2 71.9 129.9 73.2 129.8 74.5C129.6 75.8 129.5 77.1 129.5 78.4Z";
const GALLERY_BLUE =
  "M288.1 236.3C288.1 237.5 288.2 238.6 288.3 239.9C288.4 241.1 288.6 242.3 289.0 243.5C289.3 244.8 289.8 246.1 290.3 247.5C290.8 248.9 291.6 250.4 292.2 251.9C292.8 253.4 293.4 255.0 293.9 256.6C294.4 258.2 294.7 259.9 295.0 261.6C295.2 263.2 295.3 264.9 295.2 266.5C295.2 268.1 295.0 269.8 294.7 271.4C294.5 273.0 294.1 274.6 293.6 276.1C293.1 277.7 292.5 279.2 291.7 280.6C291.0 282.0 290.1 283.4 289.1 284.6C288.1 285.9 287.0 287.1 285.9 288.2C284.8 289.4 283.6 290.4 282.3 291.4C281.0 292.4 279.7 293.3 278.3 294.0C276.8 294.8 275.3 295.4 273.8 295.9C272.3 296.4 270.7 296.8 269.0 297.1C267.4 297.3 265.8 297.5 264.2 297.5C262.5 297.6 260.9 297.5 259.2 297.3C257.6 297.1 255.9 296.7 254.3 296.2C252.7 295.8 251.1 295.1 249.6 294.5C248.0 293.9 246.6 293.2 245.2 292.7C243.8 292.1 242.5 291.6 241.2 291.3C239.9 291.0 238.7 290.8 237.5 290.6C236.3 290.5 235.1 290.5 234.0 290.5C232.8 290.5 231.6 290.5 230.4 290.6C229.2 290.8 228.0 291.0 226.7 291.3C225.4 291.6 224.1 292.1 222.7 292.6C221.4 293.2 219.9 293.9 218.4 294.5C216.8 295.1 215.2 295.8 213.6 296.2C212.0 296.7 210.3 297.1 208.7 297.3C207.0 297.5 205.4 297.6 203.7 297.5C202.1 297.5 200.5 297.3 198.9 297.1C197.3 296.8 195.6 296.4 194.1 295.9C192.6 295.4 191.1 294.8 189.6 294.0C188.2 293.3 186.9 292.4 185.6 291.4C184.3 290.5 183.1 289.4 182.0 288.2C180.9 287.1 179.8 285.9 178.8 284.6C177.9 283.4 177.0 282.0 176.2 280.6C175.5 279.2 174.8 277.7 174.3 276.1C173.8 274.6 173.4 273.0 173.2 271.4C172.9 269.8 172.7 268.1 172.7 266.5C172.7 264.9 172.7 263.2 173.0 261.6C173.2 259.9 173.5 258.2 174.0 256.6C174.5 255.0 175.1 253.4 175.7 251.9C176.3 250.4 177.0 248.9 177.6 247.5C178.1 246.1 178.6 244.8 178.9 243.5C179.3 242.3 179.5 241.1 179.6 239.9C179.7 238.6 179.8 237.5 179.8 236.3C179.8 235.1 179.7 233.9 179.6 232.7C179.5 231.5 179.3 230.3 179.0 229.0C178.6 227.8 178.1 226.5 177.6 225.1C177.1 223.7 176.4 222.2 175.8 220.7C175.2 219.2 174.5 217.6 174.0 215.9C173.6 214.3 173.2 212.7 172.9 211.0C172.7 209.4 172.7 207.7 172.7 206.1C172.7 204.4 172.9 202.8 173.2 201.2C173.4 199.6 173.8 198.0 174.3 196.4C174.8 194.9 175.5 193.4 176.2 192.0C177.0 190.6 177.9 189.2 178.8 187.9C179.8 186.7 180.9 185.5 182.0 184.3C183.1 183.2 184.3 182.1 185.6 181.2C186.9 180.2 188.2 179.3 189.7 178.6C191.1 177.8 192.6 177.2 194.1 176.7C195.6 176.1 197.3 175.8 198.9 175.5C200.5 175.2 202.1 175.1 203.8 175.0C205.4 175.0 207.0 175.1 208.7 175.3C210.3 175.5 212.0 175.9 213.6 176.3C215.2 176.8 216.8 177.5 218.4 178.1C219.9 178.7 221.3 179.4 222.7 179.9C224.1 180.4 225.4 180.9 226.7 181.3C228.0 181.6 229.2 181.8 230.4 181.9C231.6 182.1 232.8 182.1 234.0 182.1C235.1 182.1 236.3 182.1 237.5 181.9C238.7 181.8 239.9 181.6 241.2 181.3C242.5 181.0 243.8 180.5 245.2 179.9C246.6 179.4 248.0 178.7 249.6 178.1C251.1 177.5 252.7 176.8 254.3 176.4C255.9 175.9 257.6 175.5 259.2 175.3C260.9 175.1 262.5 175.0 264.2 175.0C265.8 175.1 267.4 175.2 269.1 175.5C270.7 175.8 272.3 176.1 273.8 176.6C275.3 177.2 276.9 177.8 278.3 178.5C279.7 179.3 281.0 180.2 282.3 181.2C283.6 182.1 284.8 183.2 285.9 184.3C287.0 185.5 288.1 186.7 289.1 187.9C290.0 189.2 290.9 190.6 291.7 192.0C292.4 193.4 293.1 194.9 293.6 196.4C294.1 198.0 294.5 199.6 294.7 201.2C295.0 202.8 295.2 204.4 295.2 206.1C295.2 207.7 295.2 209.4 295.0 211.0C294.7 212.7 294.4 214.3 293.9 215.9C293.4 217.5 292.8 219.2 292.2 220.7C291.6 222.2 290.9 223.7 290.3 225.1C289.8 226.5 289.3 227.8 289.0 229.0C288.6 230.3 288.4 231.5 288.3 232.7C288.2 233.9 288.1 235.1 288.1 236.3Z";

const GALLERY_EDGE = {
  stroke: "var(--color-hairline)",
  strokeWidth: 1,
  vectorEffect: "non-scaling-stroke" as const,
};

/* The four shapes, each painted by its colour (a sticker's backing paints
   them all white). */
function GalleryShapes({ paint }: { paint: (fill: string) => Paint }) {
  return (
    <>
      <path d={GALLERY_YELLOW} {...paint("#FCC934")} />
      <rect
        x="170.89"
        y="19.1"
        width="136.23"
        height="110.91"
        rx="55.45"
        transform="rotate(-45 239 74.56)"
        {...paint("#EE675C")}
      />
      <circle cx="69" cy="232.48" r="65.32" {...paint("#5BB974")} />
      <path d={GALLERY_BLUE} {...paint("#669DF6")} />
    </>
  );
}
