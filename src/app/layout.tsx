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

// `modal` is the @modal parallel route: the Plant / Edit dialog opened on top of the current page.
// It lives at the root so its catch-all covers every URL (dev's strict route matching requires that).
export default function RootLayout({ children, modal }: { children: React.ReactNode; modal: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${gochi.variable}`}>
      <body>
        <Providers>
          {children}
          {modal}
        </Providers>
      </body>
    </html>
  );
}
