import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AlamBogor Safe — Bogor Nature & Eco-Tourism Safety AI Agent",
  description:
    "Agen AI keselamatan wisata alam Bogor menggunakan Gemini 2.5 Flash dan data cuaca real-time Open-Meteo untuk curug, hutan pinus, bukit, taman, agrowisata, kawah & gua.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-stone-50 text-slate-900 font-sans">
        {children}
      </body>
    </html>
  );
}
