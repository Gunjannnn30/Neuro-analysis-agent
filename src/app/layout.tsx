import type { Metadata } from "next";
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
  title: "NeuroAnalysis — Symptom, Medicine & Image Quality Checker",
  description:
    "Enter symptoms to see possible explanations, urgent warning signs, and medicine-combination risks. Educational tool only — does not diagnose, read MRI/CT scans, or replace a clinician.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="font-sans min-h-screen bg-[#f6f8fa] text-slate-900">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
