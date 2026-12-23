import type { Metadata } from "next";
import { DM_Sans, Space_Grotesk } from "next/font/google";
import "./globals.css";

const body = DM_Sans({ subsets: ["latin"], variable: "--font-body" });
const display = Space_Grotesk({ subsets: ["latin"], variable: "--font-display" });

export const metadata: Metadata = {
  title: "Toilet Royale — Choose your spot. Protect your dignity.",
  description: "Ten awkward restroom scenarios. Forty questionable decisions. One verdict on your bathroom instincts.",
  metadataBase: new URL("https://toilet-royale.vercel.app"),
  openGraph: {
    title: "Toilet Royale",
    description: "Choose your spot. Protect your dignity.",
    type: "website"
  }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${body.variable} ${display.variable}`}>{children}</body>
    </html>
  );
}
