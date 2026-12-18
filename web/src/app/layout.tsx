import type { Metadata, Viewport } from "next";
import { Mukta } from "next/font/google";
import Script from "next/script";
import { Footer } from "@/components/Footer";
import { BottomNav, Header } from "@/components/Header";
import { ANALYTICS_DOMAIN, ANALYTICS_SRC } from "@/lib/analytics";
import { AuthProvider } from "@/lib/auth";
import { CartProvider } from "@/lib/cart";
import { LanguageProvider } from "@/lib/i18n";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const mukta = Mukta({
  variable: "--font-mukta",
  subsets: ["latin", "devanagari"],
  weight: ["400", "600", "700", "800"],
});

const description =
  "Pre-mixed masala kits for one meal, measured for 1, 2 or 4 people. Made for hostel and PG students and first-time cooks.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "MasalaKit — Ek dish, ek kit", template: "%s · MasalaKit" },
  description,
  applicationName: "MasalaKit",
  keywords: ["masala kit", "ready masala", "hostel cooking", "PG food", "paneer butter masala kit", "biryani masala"],
  openGraph: { type: "website", siteName: "MasalaKit", locale: "en_IN", title: "MasalaKit — Ek dish, ek kit", description },
  twitter: { card: "summary_large_image" },
  appleWebApp: { capable: true, title: "MasalaKit", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#b8321f",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${mukta.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        {ANALYTICS_DOMAIN && (
          <>
            <Script id="plausible-queue" strategy="beforeInteractive">
              {"window.plausible=window.plausible||function(){(window.plausible.q=window.plausible.q||[]).push(arguments)}"}
            </Script>
            <Script src={ANALYTICS_SRC} data-domain={ANALYTICS_DOMAIN} strategy="afterInteractive" />
          </>
        )}
        <LanguageProvider>
          <AuthProvider>
            <CartProvider>
            <Header />
            <main className="flex-1 pb-20 md:pb-0">{children}</main>
            <Footer />
            <BottomNav />
            </CartProvider>
          </AuthProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
