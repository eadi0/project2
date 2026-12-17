import type { Metadata, Viewport } from "next";
import { Mukta } from "next/font/google";
import { BottomNav, Header } from "@/components/Header";
import { AuthProvider } from "@/lib/auth";
import { CartProvider } from "@/lib/cart";
import { LanguageProvider, T } from "@/lib/i18n";
import "./globals.css";

const mukta = Mukta({
  variable: "--font-mukta",
  subsets: ["latin", "devanagari"],
  weight: ["400", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: { default: "MasalaKit — Ek dish, ek kit", template: "%s · MasalaKit" },
  description:
    "Pre-mixed masala kits for one meal, measured for 1, 2 or 4 people. Made for hostel and PG students and first-time cooks.",
};

export const viewport: Viewport = {
  themeColor: "#b8321f",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${mukta.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <LanguageProvider>
          <AuthProvider>
            <CartProvider>
            <Header />
            <main className="flex-1 pb-20 md:pb-0">{children}</main>
            <footer className="border-t border-cream-dark bg-masala px-4 py-8 pb-24 text-center text-sm text-cream/80 md:pb-8">
              <p className="font-bold text-haldi">MasalaKit</p>
              <p>
                <T k="footer.made" />
              </p>
            </footer>
            <BottomNav />
            </CartProvider>
          </AuthProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
