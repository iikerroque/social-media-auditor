import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  title: { default: "Social Media Auditor", template: "%s · Social Media Auditor" },
  description: "Auditorías profesionales de redes sociales con puntuación por criterios e inteligencia artificial.",
  applicationName: "Social Media Auditor",
  appleWebApp: { capable: true, title: "SM Auditor", statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = { themeColor: "#F8F9FA" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
