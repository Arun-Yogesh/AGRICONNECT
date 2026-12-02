import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AGRICONNECT | Direct Farmer-to-Dealer Marketplace",
  description:
    "Eliminate middlemen. Connect verified farmers directly with verified dealers for transparent pricing, instant trust scores, and maximum farm profit.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#faf7f2] text-stone-800 antialiased">
        {children}
      </body>
    </html>
  );
}
