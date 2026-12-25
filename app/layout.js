import "./globals.css";
import { AppProvider } from "@/lib/AppContext";
import Navbar from "@/components/Navbar";

export const metadata = { title: "Kinbo" };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="bg-stone-50 text-gray-900">
        <AppProvider>
          <Navbar />
          <main className="max-w-6xl mx-auto p-4">{children}</main>
        </AppProvider>
      </body>
    </html>
  );
}