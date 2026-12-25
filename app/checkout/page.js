"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useApp } from "@/lib/AppContext";

export default function Checkout() {
  const { user, cart, total, clearCart } = useApp();
  const router = useRouter();
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [pay, setPay] = useState("cod");
  const [code, setCode] = useState("");
  const [pct, setPct] = useState(0);
  const [applied, setApplied] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  if (!user)
    return <p>Please <Link href="/login" className="underline">login</Link> to checkout.</p>;
  if (cart.length === 0)
    return <p>Your cart is empty. <Link href="/" className="underline">Shop now</Link></p>;

  const discount = Math.round((total * pct) / 100);

  const applyCoupon = async () => {
    setMsg("");
    const { data, error } = await supabase.rpc("get_coupon_percent", { p_code: code, p_subtotal: total });
    if (error) { setPct(0); setApplied(""); return setMsg(error.message); }
    setPct(data);
    setApplied(code.trim().toUpperCase());
  };

  const placeOrder = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg("");
    const { error } = await supabase.rpc("place_order", {
      p_items: cart.map((i) => ({ id: i.id, qty: i.qty })),
      p_address: address,
      p_phone: phone,
      p_payment: pay === "cod" ? "Cash on delivery" : "Online payment (demo)",
      p_coupon: applied || null,
    });
    setBusy(false);
    if (error) return setMsg(error.message);
    clearCart();
    router.push("/orders");
  };

  return (
    <form onSubmit={placeOrder} className="max-w-xl mx-auto bg-white border rounded-xl p-6 space-y-4">
      <h1 className="text-2xl font-bold">Checkout</h1>
      <input className="border rounded p-2 w-full" placeholder="Phone" required value={phone} onChange={(e) => setPhone(e.target.value)} />
      <textarea className="border rounded p-2 w-full" placeholder="Delivery address" required value={address} onChange={(e) => setAddress(e.target.value)} />
      <div className="flex gap-2">
        <input className="border rounded p-2 w-full" placeholder="Coupon code" value={code} onChange={(e) => setCode(e.target.value)} />
        <button type="button" onClick={applyCoupon} className="border border-teal-800 text-teal-800 rounded-lg px-4">Apply</button>
      </div>
      {applied && <p className="text-sm text-teal-800">Coupon {applied} applied: {pct}% off</p>}
      <div className="space-y-2">
        <label className="flex gap-2"><input type="radio" checked={pay === "cod"} onChange={() => setPay("cod")} /> Cash on delivery</label>
        <label className="flex gap-2"><input type="radio" checked={pay === "online"} onChange={() => setPay("online")} /> Online payment (demo)</label>
      </div>
      {pay === "online" && (
        <div className="space-y-2 bg-stone-50 p-3 rounded">
          <p className="text-sm text-gray-600">Demo only. No real charge. Use any numbers.</p>
          <input className="border rounded p-2 w-full" placeholder="Card number" required />
          <div className="flex gap-2">
            <input className="border rounded p-2 w-full" placeholder="MM/YY" required />
            <input className="border rounded p-2 w-full" placeholder="CVV" required />
          </div>
        </div>
      )}
      <div className="space-y-1">
        <div className="flex justify-between"><span>Subtotal</span><span>৳{total}</span></div>
        {discount > 0 && <div className="flex justify-between text-teal-800"><span>Discount</span><span>−৳{discount}</span></div>}
        <div className="flex justify-between text-xl font-bold"><span>Total</span><span>৳{total - discount}</span></div>
      </div>
      {msg && <p className="text-red-700 text-sm">{msg}</p>}
      <button disabled={busy} className="bg-orange-700 text-white rounded-lg py-2 w-full disabled:opacity-50">
        {busy ? "Placing…" : "Place order"}
      </button>
    </form>
  );
}