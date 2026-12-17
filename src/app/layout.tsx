import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "OnBoard — Access Lifecycle Manager", template: "%s · OnBoard" },
  description: "Grant every access on day one, revoke all of it on the last day.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
