import type { Metadata } from "next";

/**
 * The dashboard can be added to a phone's home screen as its own app
 * ("Tuana Admin"), which is what lets it receive order notifications.
 */
export const metadata: Metadata = {
  manifest: "/admin.webmanifest",
  appleWebApp: { capable: true, title: "Tuana Admin", statusBarStyle: "default" },
  icons: { apple: "/admin-apple-touch-icon.png" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
