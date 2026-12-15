import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CRUX — Evidence-Weighted Thesis Engine & Book X-Ray",
  description:
    "Re-score live Centaur theses by verified trader skill instead of follower reach, X-ray any Hyperliquid wallet or multi-asset book, and gate trades with verifiable evidence.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#07090d] text-slate-100 antialiased">
        {children}
      </body>
    </html>
  );
}
