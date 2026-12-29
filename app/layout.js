import "./globals.css";
import { AppProvider } from "@/lib/AppContext";
import RoleShell from "@/components/RoleShell";

export const metadata = {
  title: "Kinbo – Online Marketplace",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900 min-h-screen flex flex-col antialiased">
        <AppProvider>
          <RoleShell>{children}</RoleShell>
        </AppProvider>
      </body>
    </html>
  );
}