import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/AppShell";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CRUX — Evidence-Weighted Thesis Intelligence",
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
      className={`${plusJakarta.variable} ${jetbrainsMono.variable} dark`}
    >
      <body className="obsidian-canvas min-h-screen text-[var(--ink-primary)] antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
