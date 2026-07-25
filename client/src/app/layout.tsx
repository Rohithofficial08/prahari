import type { Metadata } from "next";
import localFont from "next/font/local";
import Sidebar from "@/components/Sidebar";
import CommandPalette from "@/components/CommandPalette";
import { ThemeProvider } from "@/components/theme";
import { LangProvider } from "@/components/lang";
import "./globals.css";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "PRAHARI — AI Investigation Co-pilot",
  description:
    "Predictive Risk & Anticipation Hub for AI-Driven Investigation — Karnataka State Police",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} antialiased font-sans`}>
        <ThemeProvider>
          <LangProvider>
            <CommandPalette />
            <div className="flex min-h-screen">
              <Sidebar />
              <main className="min-w-0 flex-1 p-6 lg:p-8">{children}</main>
            </div>
          </LangProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
