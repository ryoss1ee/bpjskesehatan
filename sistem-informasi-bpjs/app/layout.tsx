import type { Metadata } from "next";
import { MotionConfig } from "motion/react";
import "./globals.css";

export const metadata: Metadata = {
  title: "MediCare: Sistem Informasi BPJS & Rekam Medis",
  description:
    "Prototipe sistem informasi pelayanan BPJS dan rekam medis dengan alur registrasi, pemeriksaan, resep, apotek, dan rujukan rumah sakit."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" data-scroll-behavior="smooth">
      <body>
        <MotionConfig reducedMotion="user">{children}</MotionConfig>
      </body>
    </html>
  );
}
