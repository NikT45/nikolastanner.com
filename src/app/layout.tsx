import type { Metadata, Viewport } from "next";
import { Inter, Noto_Serif_SC } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import RouteTransitionListener from "@/components/RouteTransitionListener";
import ThemeToggle from "@/components/ThemeToggle";
import "./globals.css";

/* Variable Inter with the optical-size axis: display cuts tighten up at
   the name's size, text cuts stay open at body size. */
const inter = Inter({
  subsets: ["latin"],
  axes: ["opsz"],
  variable: "--font-inter",
});

/* Only the Chinese name and idiom use this, so load the light weight only. */
const notoSerifSC = Noto_Serif_SC({
  weight: ["300"],
  subsets: ["latin"],
  variable: "--font-noto-serif-sc",
  display: "swap",
  preload: false,
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8f4f1" },
    { media: "(prefers-color-scheme: dark)", color: "#0f161b" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL("https://nikolastanner.com"),
  title: "Nikolas Tanner",
  description:
    "Nikolas Tanner — incoming SWE at Google (YouTube), building consumer apps.",
  icons: {
    icon: "/newIcon.png",
    apple: "/newIcon.png",
  },
  openGraph: {
    title: "Nikolas Tanner",
    description:
      "Nikolas Tanner — incoming SWE at Google (YouTube), building consumer apps.",
    url: "https://nikolastanner.com",
    siteName: "Nikolas Tanner",
    type: "website",
    images: [
      {
        url: "/banner.png",
        width: 1200,
        height: 627,
        alt: "nikolas tanner",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Nikolas Tanner",
    description:
      "Nikolas Tanner — incoming SWE at Google (YouTube), building consumer apps.",
    images: ["/banner.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${notoSerifSC.variable}`} suppressHydrationWarning>
      <head>
        {/* Resolve the theme before first paint: a saved choice wins, then
            the OS preference. Runs inline so there is no flash. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.setAttribute("data-theme",t)}catch(e){document.documentElement.setAttribute("data-theme","dark")}})()`,
          }}
        />
      </head>
      <body className="bg-bg text-text antialiased min-h-screen">
        <RouteTransitionListener />
        {children}
        <ThemeToggle />
        <Analytics />
      </body>
    </html>
  );
}
