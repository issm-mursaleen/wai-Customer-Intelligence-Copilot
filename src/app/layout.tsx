import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "wAI Customer Intelligence Copilot",
  description: "AI-driven customer segmentation and upsell intelligence powered by Alara OS",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="light">
      <body>{children}</body>
    </html>
  );
}
