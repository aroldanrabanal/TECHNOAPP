import type { Metadata } from "next";
import { Geist_Mono, Orbitron } from "next/font/google";
import "./globals.css";

import { CyberBackground } from "@/components/cyber-background";
import { CyberCursor } from "@/components/cyber-cursor";
import { MainMenu } from "@/components/main-menu";
import { getDataSourceModeFromCookies } from "@/lib/data-source-mode";

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const orbitron = Orbitron({
  variable: "--font-orbitron",
  subsets: ["latin"],
  weight: ["400", "700", "900"],
});

export const metadata: Metadata = {
  title: "Prague RA Guide",
  description: "Resident Advisor style guide for Prague electronic events",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const dataSourceMode = await getDataSourceModeFromCookies();

  return (
    <html
      lang="es"
      className={`${geistMono.variable} ${orbitron.variable} h-full antialiased`}
    >
      <body className="relative min-h-full flex flex-col">
        <CyberBackground />
        <CyberCursor />
        <div className="relative z-10 flex min-h-full flex-col">
          <MainMenu initialDataSourceMode={dataSourceMode} />
          <div className="flex-1 pt-20">{children}</div>
        </div>
      </body>
    </html>
  );
}
