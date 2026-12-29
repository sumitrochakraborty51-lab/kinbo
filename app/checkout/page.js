"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useApp } from "@/lib/AppContext";

const METHODS = [
  ["cod", "Cash on delivery", "Pay when you receive"],
  ["bkash", "bKash", "Send money, enter TrxID"],
  ["nagad", "Nagad", "Send money, enter TrxID"],
  ["card", "Card (demo)", "No real charge"],
];
const NAMES = { cod: "Cash on delivery", bkash: "bKash", nagad: "Nagad", card: "Card (demo)" };

export default function Checkout() {
  const { user, cart, total, clearCart } = useApp();
  const router = useRouter();
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [pay, setPay] = useState("cod");
  const [trx, setTrx] = useState("");
  const [code, setCode] = useState("");
  const [pct, setPct] = useState(0);
  const [applied, setApplied] = useState("");
  const [cfg, setCfg] = useState({});
  const [family, setFamily] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.from("site_settings").select("*").then(({ data }) => {
      const m = {};
      (data || []).forEach((r) => (m[r.key] = r.value));
      setCfg(m);
    });
  }, []);
  useEffect(() => {
    if (!user) return;
    supabase.from("family_cards").select("status").eq("user_id", user.id).maybeSingle()
      .then(({ data }) => setFamily(data?.status === "approved"));
  }, [user]);

  if (!user)
    return <p>Please <Link href="/login" className="underline">login</Link> to checkout.</p>;
  if (cart.length === 0)
    return <p>Your cart is empty. <Link href="/" className="underline">Shop now</Link></p>;

  const discount = Math.round((total * pct) / 100);
  const famPct = family ? Number(cfg.family_discount || 0) : 0;
  const famDisc = Math.round((total * famPct) / 100);
  const ship = total >= Number(cfg.free_delivery_over ?? Infinity) ? 0 : Number(cfg.delivery_fee || 0);
  const grand = Math.max(total - discount - famDisc, 0) + ship;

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
      p_payment: NAMES[pay],
      p_coupon: applied || null,
      p_trx: trx || null,
    });
    setBusy(false);
    if (error) return setMsg(error.message);
    clearCart();
    router.push("/orders");
  };

  return (
    <form onSubmit={placeOrder} className="grid md:grid-cols-3 gap-4">
      <div className="md:col-span-2 space-y-4">
        <div className="bg-white rounded-xl p-5 space-y-3">
          <h2 className="text-lg font-bold">Delivery details</h2>
          <input className="border rounded p-2 w-full" placeholder="Phone" required value={phone} onChange={(e) => setPhone(e.target.value)} />
          <textarea className="border rounded p-2 w-full" placeholder="Full delivery address" required value={address} onChange={(e) => setAddress(e.target.value)} />
        </div>
        <div className="bg-white rounded-xl p-5 space-y-3">
          <h2 className="text-lg font-bold">Payment method</h2>
          <div className="grid grid-cols-2 gap-3">
            {METHODS.map(([k, name, hint]) => (
              <button type="button" key={k} onClick={() => setPay(k)}
                className={`text-left border rounded-lg p-3 ${pay === k ? "border-orange-700 bg-orange-50 border-2" : ""}`}>
                <b>{name}</b><div className="text-xs text-gray-600">{hint}</div>
              </button>
            ))}
          </div>
          {(pay === "bkash" || pay === "nagad") && (
            <div className="bg-gray-50 rounded-lg p-3 space-y-2">
              <p className="text-sm">
                Send <b>৳{grand}</b> to <b>{cfg[`${pay}_number`] || "the shop number"}</b> using {NAMES[pay]} (Send Money), then enter the transaction ID below. We confirm your payment before shipping.
              </p>
              <input className="border rounded p-2 w-full" placeholder="Transaction ID (TrxID)" required value={trx} onChange={(e) => setTrx(e.target.value)} />
            </div>
          )}
          {pay === "card" && (
            <div className="bg-gray-50 rounded-lg p-3 space-y-2">
              <p className="text-sm text-gray-600">Demo only. No real charge. Use any numbers.</p>
              <input className="border rounded p-2 w-full" placeholder="Card number" required />
              <div className="flex gap-2">
                <input className="border rounded p-2 w-full" placeholder="MM/YY" required />
                <input className="border rounded p-2 w-full" placeholder="CVV" required />
              </div>
            </div>
          )}
        </div>
      </div>
      <div className="bg-white rounded-xl p-5 space-y-3 h-fit">
        <h2 className="text-lg font-bold">Order summary</h2>
        <div className="flex gap-2">
          <input className="border rounded p-2 w-full" placeholder="Coupon code" value={code} onChange={(e) => setCode(e.target.value)} />
          <button type="button" onClick={applyCoupon} className="border border-orange-700 text-orange-700 rounded-lg px-3">Apply</button>
        </div>
        {applied && <p className="text-sm text-green-800">Coupon {applied}: {pct}% off</p>}
        <div className="space-y-1 text-sm">
          <div className="flex justify-between"><span>Subtotal</span><span>৳{total}</span></div>
          {discount > 0 && <div className="flex justify-between text-green-800"><span>Coupon</span><span>−৳{discount}</span></div>}
          {famDisc > 0 && <div className="flex justify-between text-green-800"><span>Family card ({famPct}%)</span><span>−৳{famDisc}</span></div>}
          <div className="flex justify-between"><span>Delivery</span><span>{ship === 0 ? "Free" : `৳${ship}`}</span></div>
          <div className="flex justify-between text-lg font-bold border-t pt-2"><span>Total</span><span className="text-orange-700">৳{grand}</span></div>
        </div>
        {msg && <p className="text-red-700 text-sm">{msg}</p>}
        <button disabled={busy} className="bg-orange-700 text-white rounded-lg py-3 w-full font-semibold disabled:opacity-50">
          {busy ? "Placing…" : "Place order"}
        </button>
      </div>
    </form>
  );
}