import type { Metadata } from "next";
import { IBM_Plex_Sans, Space_Grotesk } from "next/font/google";

import "./globals.css";

const heading = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-heading",
  weight: ["500", "700"]
});

const body = IBM_Plex_Sans({
  subsets: ["latin"],
  variable: "--font-body",
  weight: ["400", "500", "600", "700"]
});

export const metadata: Metadata = {
  metadataBase: new URL("https://course-completion-nudger.app"),
  title: {
    default: "Course Completion Nudger",
    template: "%s | Course Completion Nudger"
  },
  description:
    "Smart reminders that help course creators boost completion rates with behavior-based nudges.",
  openGraph: {
    title: "Course Completion Nudger",
    description:
      "Automate personalized nudges for inactive students and improve course completion outcomes.",
    type: "website",
    siteName: "Course Completion Nudger"
  },
  twitter: {
    card: "summary_large_image",
    title: "Course Completion Nudger",
    description:
      "Smart reminders to boost online course completion rates and reduce refund pressure."
  },
  robots: {
    index: true,
    follow: true
  },
  keywords: [
    "course completion",
    "edtech analytics",
    "student retention",
    "course reminders",
    "teachable automation",
    "thinkific webhook"
  ]
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${heading.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
