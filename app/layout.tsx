import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL("https://aegis-risk-monitor.sites.openai.com"),
  title: { default: "AEGIS — AI Risk Intelligence", template: "%s · AEGIS" },
  description: "A working cyber-fraud and quantum-risk correlation prototype for banking security operations.",
  keywords: ["banking security", "fraud detection", "threat intelligence", "quantum risk", "cybersecurity telemetry"],
  icons: { icon: "/favicon.svg", shortcut: "/favicon.svg" },
  openGraph: {
    title: "AEGIS — See the attack before the money moves",
    description: "Replay real banking risk patterns across identity, endpoint, network, payments and cryptography.",
    type: "website",
    images: [{ url: "/og.png", width: 1792, height: 930, alt: "AEGIS cyber, fraud and quantum risk intelligence" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "AEGIS — See the attack before the money moves",
    description: "Cyber, fraud and quantum-risk intelligence for banking security operations.",
    images: ["/og.png"],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body className={`${geistSans.variable} ${geistMono.variable}`}>{children}</body></html>;
}
