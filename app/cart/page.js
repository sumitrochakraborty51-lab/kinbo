"use client";
import Link from "next/link";
import { useApp } from "@/lib/AppContext";

export default function Cart() {
  const { cart, setQty, removeItem, total } = useApp();

  if (cart.length === 0)
    return (
      <div className="text-center py-16">
        <h1 className="text-2xl font-bold">Your cart is empty</h1>
        <Link href="/" className="underline">Continue shopping</Link>
      </div>
    );

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <h1 className="text-2xl font-bold">Shopping cart</h1>
      {cart.map((i) => (
        <div key={i.id} className="bg-white border rounded-xl p-4 flex items-center gap-4">
          {i.image_url ? <img src={i.image_url} alt="" className="w-16 h-16 object-cover rounded" /> : <div className="w-16 h-16 bg-teal-50 rounded" />}
          <div className="flex-1 font-semibold">{i.name}</div>
          <div className="flex items-center border rounded">
            <button className="px-3 py-1" onClick={() => setQty(i.id, i.qty - 1)}>−</button>
            <span className="px-3">{i.qty}</span>
            <button className="px-3 py-1" onClick={() => setQty(i.id, i.qty + 1)}>+</button>
          </div>
          <div className="w-24 text-right font-bold">৳{i.price * i.qty}</div>
          <button className="text-red-700 text-sm" onClick={() => removeItem(i.id)}>Remove</button>
        </div>
      ))}
      <div className="flex justify-between items-center text-xl font-bold">
        <span>Total: ৳{total}</span>
        <Link href="/checkout" className="bg-orange-700 text-white rounded-lg px-6 py-2">Checkout</Link>
      </div>
    </div>
  );
}