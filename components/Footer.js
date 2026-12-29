import Link from "next/link";

export default function Footer() {
  return (
    <footer className="bg-teal-950 text-teal-100 mt-10">

      <div className="max-w-6xl mx-auto px-4 py-10 grid grid-cols-2 md:grid-cols-4 gap-6 text-sm">

        <div>

          <div className="text-2xl font-extrabold text-white">
            Kinbo
          </div>

          <p className="mt-2">
            One marketplace for many trusted shops.
          </p>

        </div>

        <div className="space-y-2">

          <b className="text-white">Shopping</b>

          <Link href="/" className="block hover:underline">
            Browse products
          </Link>

          <Link href="/orders" className="block hover:underline">
            My orders
          </Link>

        </div>

        <div className="space-y-2">

          <b className="text-white">Sell on Kinbo</b>

          <Link href="/register" className="block hover:underline">
            Open your shop
          </Link>

        </div>

        <div className="space-y-2">

          <b className="text-white">Payment method</b>

          <p>Cash on delivery</p>

          <p className="text-xs text-teal-200">
            Pay the seller when your order is delivered.
          </p>

        </div>

      </div>

      <div className="border-t border-teal-800 text-center text-xs py-4">
        © 2026 Kinbo. All rights reserved.
      </div>

    </footer>
  );
}