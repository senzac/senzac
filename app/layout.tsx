import type { Metadata } from "next";
import { Inter, Saira_Extra_Condensed } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const saira = Saira_Extra_Condensed({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-saira",
});

export const metadata: Metadata = {
  title: "SENZAC",
  description: "SENZAC - Premium streetwear T-shirts from Bangladesh",
  icons: {
    icon: "/logo/icon-white-on-black.svg",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${saira.variable}`}
      suppressHydrationWarning
    >
      <body className="flex min-h-screen flex-col">
        <Header />
        <div className="flex-1">{children}</div>
        <Footer />
      </body>
    </html>
  );
}