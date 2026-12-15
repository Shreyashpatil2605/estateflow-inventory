import type { Metadata } from "next";
import { ThemeProvider } from "@/components/ThemeProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "EstateFlow | Real Estate Builder & Unit Inventory Management",
  description:
    "Modern SaaS platform for real estate builders and homebuyers to manage projects, towers, floor-wise unit inventory, and atomic unit holds.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <body
        className="min-h-screen bg-[var(--bg-canvas)] font-sans text-[var(--text-primary)] transition-colors duration-200"
        suppressHydrationWarning
      >
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
