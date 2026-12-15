import type { Metadata } from "next";
import { IBM_Plex_Mono, Public_Sans } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/AppShell";

const publicSans = Public_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-public-sans",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CRUX — Evidence-Weighted Thesis Terminal",
  description:
    "Re-score live Centaur market theses by verified trader skill instead of follower reach, X-ray any Hyperliquid wallet or multi-asset book, and gate trades with verifiable evidence.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${publicSans.variable} ${ibmPlexMono.variable} dark`}
    >
      <body className="min-h-screen bg-[var(--ground)] text-[var(--text)] antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
