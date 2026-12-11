import type { Metadata } from "next";
import { AppProvider } from "@/components/app-provider";
import "./globals.css";
import "./animations.css";
import "leaflet/dist/leaflet.css";

export const metadata: Metadata = {
  title: "JeevaSetu | A bridge from surplus to shared wellbeing",
  description:
    "An intelligent food redistribution and sustainable organic waste management system for the ATME College of Engineering locality pilot.",
  icons: {
    icon: "/icon.svg",
    shortcut: "/icon.svg",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
