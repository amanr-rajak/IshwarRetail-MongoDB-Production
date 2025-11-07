import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Providers } from "@/components/providers";
import { WebSocketErrorHandler } from "@/components/websocket-error-handler";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: 'swap',
  fallback: ['system-ui', 'arial'],
});

export const metadata: Metadata = {
  title: "Sachdeva ERP + POS System",
  description: "Comprehensive retail management system with ERP, POS, and E-commerce capabilities",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${inter.variable} font-sans antialiased`}
      >
        <Providers>
          <WebSocketErrorHandler />
          {children}
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}
