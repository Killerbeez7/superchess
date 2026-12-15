import type { Metadata, Viewport } from "next";
import { Besley, Hanken_Grotesk } from "next/font/google";

import { AppShell } from "@/components/app-shell/AppShell";
import { PREFERENCES_BOOT_SCRIPT } from "@/features/preferences/preferences";

import { Providers } from "./providers";
import "./globals.css";

const besley = Besley({
  variable: "--font-besley",
  subsets: ["latin"],
  weight: ["600", "700"],
});

const hanken = Hanken_Grotesk({
  variable: "--font-hanken",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    template: "%s · SuperChess",
    default: "SuperChess",
  },
  description: "Real-time online chess against friends, strangers and a bot. Classic rules now, new ones coming.",
};

export const viewport: Viewport = {
  colorScheme: "dark light",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#2a2723" },
    { media: "(prefers-color-scheme: light)", color: "#e6e2db" },
  ],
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
      data-board="walnut"
      suppressHydrationWarning
      className={`${besley.variable} ${hanken.variable}`}
    >
      <head>
        {/* Sets the saved theme and board before the first paint. */}
        <script dangerouslySetInnerHTML={{ __html: PREFERENCES_BOOT_SCRIPT }} />
      </head>
      <body>
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
