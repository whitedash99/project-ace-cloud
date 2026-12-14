import type { Metadata, Viewport } from "next";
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
  title: "Project ACE Cloud — Aura Prism AI Companion & Windows Agent",
  description:
    "Download Project ACE for Windows (64-bit) and install the Mobile PWA companion with lock-screen VAPID push alarms, durable QStash scheduling, and remote Windows execution.",
  applicationName: "Project ACE",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Project ACE",
  },
  icons: {
    icon: [
      { url: "/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icon-192x192.png", sizes: "192x192", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#060811" },
    { media: "(prefers-color-scheme: light)", color: "#F3F6FC" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col aura-grid selection:bg-cyan-400/30">
        {children}
      </body>
    </html>
  );
}
