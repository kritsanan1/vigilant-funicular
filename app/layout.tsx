import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import localFont from "next/font/local";
import { CLERK_CLIENT_ENABLED } from "@/lib/clerk";
import "./globals.css";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
});

const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
});

export const metadata: Metadata = {
  title: {
    default: "ClinicFlow — ระบบบริหารคลินิกครบวงจร",
    template: "%s · ClinicFlow",
  },
  description:
    "Clinic Management SaaS สำหรับคลินิกไทย: ผู้ป่วย นัดหมาย ซิสเต็ม EMR ใบแจ้งหนี้ VAT 7% คลังยา และรายงานรายได้ — รองรับ PDPA และบริหารหลายคลินิกในระบบเดียว",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const body = (
    <body className="min-h-screen bg-white text-gray-900 antialiased">
      {children}
    </body>
  );

  return (
    <html lang="th" className={`${geistSans.variable} ${geistMono.variable}`}>
      {/*
        ClerkProvider is only rendered when the app was built with Clerk keys.
        Without keys the app runs in demo mode (lib/session.ts) so it stays
        fully browsable in sandboxes and local dev.
      */}
      {CLERK_CLIENT_ENABLED ? <ClerkProvider>{body}</ClerkProvider> : body}
    </html>
  );
}
