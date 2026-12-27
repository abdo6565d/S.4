import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@/styles/globals.css";
import AppProviders from "@/components/providers/AppProviders";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import FacebookFloat from "@/components/layout/FacebookFloat";
import ChatAssistant from "@/components/layout/ChatAssistant";
import AnalyticsTracker from "@/components/layout/AnalyticsTracker";
import PageTransition from "@/components/animations/PageTransition";

export const metadata: Metadata = {
  title: "Mindivora — STEAM and Robotics Education",
  description: "Hands-on online STEAM courses for ages 7–18: Robotics, Game Development, Mobile Development, Web Development and 3D Design. 8 sessions per level, 2 per week.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <body>
        <AppProviders>
          <Header />
          <PageTransition>{children}</PageTransition>
          <Footer />
          <FacebookFloat />
          <ChatAssistant />
          <AnalyticsTracker />
        </AppProviders>
      </body>
    </html>
  );
}
