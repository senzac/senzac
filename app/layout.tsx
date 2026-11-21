import type { Metadata } from "next";
import { Inter, Saira_Extra_Condensed } from "next/font/google";
import "./globals.css";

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
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
  ),
  title: {
    default: "SENZAC",
    template: "%s | SENZAC",
  },
  description: "SENZAC - Premium streetwear T-shirts from Bangladesh",
  icons: {
    icon: "/logo/icon-white-on-black.svg",
  },
  openGraph: {
    siteName: "SENZAC",
    type: "website",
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
      <body>{children}</body>
    </html>
  );
}