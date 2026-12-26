import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/AppShell";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "NeuroAnalysis — symptoms, medicines and image quality, in plain words",
  description:
    "Describe symptoms and see possible explanations, urgent warning signs and medicine-combination risks, with the reasoning shown. Educational tool only: it does not diagnose, does not read MRI or CT scans, and does not replace a clinician.",
  applicationName: "NeuroAnalysis",
  authors: [{ name: "Gunjan Jain", url: "https://github.com/Gunjannnn30" }],
  keywords: [
    "neurology",
    "differential diagnosis",
    "symptom checker",
    "drug interactions",
    "clinical decision support",
  ],
  openGraph: {
    title: "NeuroAnalysis — a second opinion you can read",
    description:
      "Possible explanations, urgent signs and medicine conflicts, with the reasoning shown. Educational tool, not a medical device.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#0a1220",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
