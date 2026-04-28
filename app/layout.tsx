import type { Metadata } from "next";
import { Inter } from "next/font/google";
import AppFeedback from "@/components/AppFeedback";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Music Player",
  description: "A minimalist music player for local audio files",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className={`${inter.variable} min-h-full flex flex-col`}>
        {children}
        <AppFeedback />
      </body>
    </html>
  );
}
