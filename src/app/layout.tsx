import type { Metadata } from "next";
import { Inter, Gochi_Hand } from "next/font/google";
import { Providers } from "@/presentation/providers";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-inter" });
const gochi = Gochi_Hand({ subsets: ["latin"], weight: "400", variable: "--font-hand" });

export const metadata: Metadata = {
  title: "Burrow · Small habits, deep roots.",
  description: "A playful habit tracker. Every day you tend a habit, Wumbo digs a little deeper.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${gochi.variable}`}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
