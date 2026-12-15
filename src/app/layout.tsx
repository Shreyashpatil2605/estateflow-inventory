import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { ThemeProvider } from "@/components/ThemeProvider";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "EstateFlow | Luxury Real Estate Builder & Unit Inventory",
  description:
    "Modern Luxury Real Estate SaaS platform for builders and homebuyers to manage projects, towers, floor-wise unit inventory, and atomic unit holds.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="light"
      className={plusJakartaSans.variable}
      suppressHydrationWarning
    >
      <body
        className="min-h-screen bg-[var(--bg-canvas)] font-sans text-[var(--text-primary)] transition-colors duration-200"
        style={{ fontFamily: "var(--font-jakarta), system-ui, sans-serif" }}
        suppressHydrationWarning
      >
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
