import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/components/AppProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "KAAM-SETU | Digital Worker Identity, Portfolio & Employment Platform",
  description:
    "Har Hunar Ki Pehchaan. Har Worker Ko Kaam. Empowering India's skilled & semi-skilled workers with digital QR identities, work portfolios, and direct job access.",
  icons: {
    icon: {
      url: "/logo.png",
      type: "image/png",
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900 antialiased">
        <AppProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </AppProvider>
      </body>
    </html>
  );
}
