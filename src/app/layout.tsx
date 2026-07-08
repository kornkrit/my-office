import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AgentsProvider } from "@/components/AgentsProvider";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "AI Agent Office",
  description: "Order and monitor AI agents",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} dark`}>
      <body className="antialiased bg-gray-950 text-gray-100 min-h-screen">
        <AgentsProvider>{children}</AgentsProvider>
      </body>
    </html>
  );
}
