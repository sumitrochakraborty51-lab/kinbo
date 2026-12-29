import Link from "next/link";

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-300 mt-10">
      <div className="max-w-6xl mx-auto px-4 py-10 grid grid-cols-2 md:grid-cols-4 gap-6 text-sm">
        <div>
          <div className="text-2xl font-extrabold text-white">Kinbo</div>
          <p className="mt-2">One marketplace for many trusted shops.</p>
        </div>
        <div className="space-y-1">
          <b className="text-white">Customer care</b>
          <div>Help centre</div>
          <div>Returns and refunds</div>
          <div><Link href="/orders" className="underline">Track my order</Link></div>
        </div>
        <div className="space-y-1">
          <b className="text-white">Sell on Kinbo</b>
          <div><Link href="/register" className="underline">Open your shop</Link></div>
          <div>Seller guide</div>
        </div>
        <div className="space-y-1">
          <b className="text-white">Payment methods</b>
          <div>Cash on delivery</div>
          <div>bKash · Nagad</div>
          <div>Card (demo)</div>
        </div>
      </div>
      <div className="border-t border-gray-700 text-center text-xs py-4">© 2026 Kinbo. All rights reserved.</div>
    </footer>
  );
}