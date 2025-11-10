import type { Metadata } from "next";
import { Providers } from "@/components/providers";
import { WebSocketErrorHandler } from "@/components/websocket-error-handler";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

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
        className="font-sans antialiased"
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
