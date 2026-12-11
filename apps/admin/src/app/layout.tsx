import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Detragram Admin — Broadcast Channel",
  description: "Manage your Detragram Telegram-style broadcast channel.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
