import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Faith & Wellness Challenge",
  description: "Thompson Family weight loss & wellness tracker",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-gradient-to-b from-green-50 to-white text-slate-900 font-sans">
        {children}
      </body>
    </html>
  );
}
