import type { Metadata, Viewport } from "next";
import "./globals.css";

import { clashDisplay } from "@/fonts";
import companyData from "@/data/company";
import "keen-slider/keen-slider.min.css";
import InstantPreloader from "@/components/reusables/InstantPreloader";
import { AuthProvider } from "@/contexts/AuthContext";
import { CartProvider } from "@/providers/CartProvider";
import { CheckoutProvider } from "@/providers/CheckoutProvider";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_BASE_URL ||
    "https://osvidcompany.com"
  ),
  title: companyData.openGraph.title,
  description: companyData.description,
  keywords: companyData.keywords,
  openGraph: companyData.openGraph,
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "32x32" },
      { url: "/favicon.png", type: "image/png", sizes: "64x64" },
    ],
    apple: "/apple-icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className="scroll-smooth scroll-pt-20"
      suppressHydrationWarning
    >
      <head>
        <meta httpEquiv="Cache-Control" content="no-cache, no-store, must-revalidate, max-age=0" />
        <meta httpEquiv="Pragma" content="no-cache" />
        <meta httpEquiv="Expires" content="0" />
      </head>
      <body className={`${clashDisplay.variable} antialiased bg-white`}>
        <AuthProvider>
          <CartProvider>
            <CheckoutProvider>
              <InstantPreloader />
              {children}
            </CheckoutProvider>
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
