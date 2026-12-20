import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Satranç Kaşifi • Okul",
  description: "Okul satranç kulübü ve turnuva yönetimi",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr">
      <body className="antialiased">{children}</body>
    </html>
  );
}
