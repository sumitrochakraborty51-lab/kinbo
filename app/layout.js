import "./globals.css";
import { AppProvider } from "@/lib/AppContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const metadata = { title: "Kinbo – Online Marketplace" };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="bg-gray-100 text-gray-900 min-h-screen flex flex-col">
        <AppProvider>
          <Navbar />
          <main className="max-w-6xl w-full mx-auto p-4 flex-1">{children}</main>
          <Footer />
        </AppProvider>
      </body>
    </html>
  );
}