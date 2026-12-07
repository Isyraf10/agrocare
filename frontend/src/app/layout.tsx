import type { Metadata } from "next";
import { I18nProvider } from "@/components/I18nProvider";
import { ServiceWorkerRegistration } from "@/components/ServiceWorkerRegistration";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

export const metadata: Metadata = {
  title: "AgroCare",
  description: "Farm management for growers",
  manifest: "/manifest.json"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ms">
      <body>
        <ServiceWorkerRegistration />
        <I18nProvider>
          <SiteHeader />
          <main className="content">{children}</main>
        </I18nProvider>
      </body>
    </html>
  );
}
