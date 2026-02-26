import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Bus Duty Tracker",
  description: "Internal tracker for school bus duty supervision",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} min-h-screen bg-transparent font-sans text-slate-900 antialiased`}
      >
        <div className="min-h-screen">
          <header className="border-b border-slate-200 bg-white">
            <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
              <span className="text-lg font-semibold">Bus Duty Tracker</span>
              <nav className="flex gap-4 text-sm font-medium text-slate-700">
                <Link className="hover:text-slate-900" href="/">
                  Calendar
                </Link>
                <Link className="hover:text-slate-900" href="/stats">
                  Stats
                </Link>
                <Link className="hover:text-slate-900" href="/settings">
                  Settings
                </Link>
              </nav>
            </div>
          </header>
          <main className="mx-auto w-full max-w-6xl px-4 pb-12 pt-8 sm:px-6">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
